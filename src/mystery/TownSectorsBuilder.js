import * as THREE from 'three';
import { isClearForTree } from './worldClearance.js';

/**
 * Expands Marigold Cobblestone Lane into 4 distinct, sunlit, explorable
 * European town districts with zero fog, zero glow, and crisp daylight craft:
 *
 *  1. West Windmill & Artisan Quarter (`artisan_quarter`, x: -74..-37, z: 12..52)
 *     - Tapered stone & half-timber windmill with 4 spinning lattice cloth sails
 *     - Explorable Schwarzwald Toy & Dollhouse (`toy_shop`)
 *     - Explorable Gilded Violin & Music House (`music_shop`)
 *     - Striped open-air market stalls with produce crates & blossom trees
 *
 *  2. East Canal Promenade & Bridge District (`canal_district`, x: 38..77, z: 12..52)
 *     - Sparkling turquoise canal (x: 54..66) with stone quays & bollards
 *     - Walkable arched sandstone bridge (x: 52..68, z: 26..34)
 *     - 2 bobbing painted wooden canal boats with striped canopies
 *     - 5 colorful Burano/Nyhavn stepped-gable canal rowhouses along East Bank
 *     - Explorable Harbor Gelato & Espresso (`gelato_shop`)
 *
 *  3. North-East Vineyard & Rose Gazebo Park (`vineyard_park`, x: 36..54, z: -21..18)
 *     - Lush daisy-flecked meadow grass, cypress trees & stone garden walls
 *     - White octagonal gazebo bandstand with scalloped teal dome
 *     - Wisteria/rose vine arbors, grapevine trellises, birdbath & curved benches
 *
 *  4. South Festival Carousel Square (`grand_square`, x: -36..30, z: 54..79)
 *     - Wide cobblestone avenue beside Clara Books (x: -35..-24.2)
 *     - Animated spinning Birthday Carousel Pavilion with 6 bobbing horses
 *     - 4 colorful medieval festival tents, banquet tables & pennant bunting
 */
export class TownSectorsBuilder {
  constructor(venue, lane) {
    this.v = venue;
    this.lane = lane;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.windmillSails = null;
    this.canalBoats = [];
    this.carouselSpinner = null;
    this.carouselHorses = [];
    this.carouselSpeed = 1.0;
    this.carouselAngle = 0;
    this._lastT = 0;
    this.buntingFlags = [];
    this.toyTrain = null;
    this.toyTrainCenter = null;
    this.weathervane = null;
    this.laundrySheets = [];
  }

  _box(w, h, d, mat, x, y, z, opts = {}) {
    return this.v._box(w, h, d, mat, x, y, z, opts);
  }

  _col(x0, x1, z0, z1, y0 = 0, y1 = 5.0, blockCam = true, tag = '') {
    this.v._addCol(x0, x1, z0, z1, y0, y1, blockCam, tag);
  }

  /** Smooth ground height helper for the arched East Canal Bridge (x: 52..68, z: 26..34). */
  getBridgeHeightAt(x, z) {
    if (x >= 52.0 && x <= 68.0 && z >= 26.0 && z <= 34.0) {
      const t = (x - 60.0) / 8.0; // -1..1
      return Math.max(0, (1 - t * t) * 1.05);
    }
    return 0;
  }

  build() {
    this._buildWestArtisanQuarter();
    this._buildEastCanalDistrict();
    this._buildVineyardPark();
    this._buildFestivalSquare();
    this._buildOuterPerimeters();
  }

  // ---------------------------------------------------------------------------
  // 1. WEST WINDMILL & ARTISAN QUARTER (x: -74..-37, z: 12..52)
  // ---------------------------------------------------------------------------
  _buildWestArtisanQuarter() {
    // Rich honey-ochre cobblestone plaza & connecting sandstone terrace
    const plazaCobble = new THREE.Mesh(
      new THREE.PlaneGeometry(39, 26),
      this.pbr.cobblestoneLane([9, 6], '#7a6856')
    );
    plazaCobble.rotation.x = -Math.PI / 2;
    plazaCobble.position.set(-55.5, -0.012, 30.5);
    plazaCobble.receiveShadow = true;
    this.root.add(plazaCobble);

    const walkMat = this.pbr.footpathFlagstone([10, 2.5], '#bd8d64');
    const walkS = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, 7.2), walkMat);
    walkS.position.set(-55.0, -0.08, 39.2); walkS.receiveShadow = true;
    const walkN = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, 10.5), this.pbr.meadowGrass([6, 2]));
    walkN.position.set(-55.5, -0.085, 17.5); walkN.receiveShadow = true;
    this.root.add(walkS, walkN);

    // Granite curbs lining west plaza road edge
    const curbMat = this.pbr.dressedStone('#7e6856', [10, 1]);
    this._box(36, 0.2, 0.34, curbMat, -56, -0.02, 35.6);
    this._box(36, 0.2, 0.34, curbMat, -56, -0.02, 23.6);

    // Sector signpost greeting players emerging from the West Gatehouse
    this._addSectorSign(-40.5, 25.0, Math.PI / 2, 'ARTISAN QUARTER', 'WINDMILL · TOYS · MUSIC', '#4f3563', '#f7d98a');

    // Soaring Stone & Half-Timber Windmill Tower at (-60, 19.5)
    this._buildWindmill(-60.0, 19.5);

    // Two colorful striped European market stalls on north plaza edge (clear of road!)
    this._buildMarketStall(-47.0, 22.8, '#2859a8', '#fff4d6', 'FRUIT & HONEY', [0xe8485a, 0xf5be38, 0xf27d32]);
    this._buildMarketStall(-53.5, 22.8, '#b83044', '#fff6e5', 'ARTISAN BREAD', [0xd99b26, 0xc28a52, 0x8f5b2e]);

    // Explorable Shop 1: Schwarzwald Toy & Dollhouse (x: -54..-43, z: 42..51)
    this.lane._buildShopShell({
      x0: -54, x1: -43, z0: 42, z1: 51, doorX: -48.5, doorW: 2.5,
      floorMat: this.pbr.parquetFloor('#8f613b', [4, 4]),
      lowerMat: this.pbr.plasterWall('#9b8fd4', [2, 1], 0.8),
      upperMat: this.pbr.halfTimberWall('#fff5d6', '#563928', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#fff5d6', '#563928', [1, 1]),
      tileMat: this.pbr.roofTiles('#6e3554', [4, 3]),
      facing: 'north', name: 'SCHWARZWALD TOYS', sub: 'DOLLHOUSES & TRAINS', signBg: '#5a3470',
      awning: ['#e0635a', '#fff8eb'], dormer: true, chimney: true, shutterHex: '#3c7a78',
      flowerHexes: [0xf5be38, 0xe85a98, 0x5aa6d9], doorHex: '#5a3470',
      customWinMat: this.pbr.extraShopWindow('toy'),
      frescoAccent: '#e0635a', crestA: '#5a3470', crestB: '#f5be38',
    });
    this._buildToyShopProps(-48.5, 46.5);
    this.lane._addFramedArt(-48.5, 2.5, 50.5, 2.1, 1.3, Math.PI, 'village');
    this.lane._addBarrelOrCrate(-43.8, 40.8, 'crate');

    // Explorable Shop 2: Gilded Violin & Music House (x: -68..-57, z: 42..51)
    this.lane._buildShopShell({
      x0: -68, x1: -57, z0: 42, z1: 51, doorX: -62.5, doorW: 2.5,
      floorMat: this.pbr.parquetFloor('#613d26', [4, 4]),
      lowerMat: this.pbr.plasterWall('#b84457', [2, 1], 0.8),
      upperMat: this.pbr.halfTimberWall('#fff0d2', '#4a2b1d', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#fff0d2', '#4a2b1d', [1, 1]),
      tileMat: this.pbr.roofTiles('#2f5e4b', [4, 3]),
      facing: 'north', name: 'GILDED VIOLIN', sub: 'LUTHIER & SHEET MUSIC', signBg: '#6e2130',
      awning: ['#d9a032', '#fff7e6'], dormer: false, chimney: true, shutterHex: '#2e5948',
      flowerHexes: [0xf5cf58, 0xe8486c, 0xfff5e4], doorHex: '#4f1b24',
      customWinMat: this.pbr.extraShopWindow('music'),
      frescoAccent: '#d9a032', crestA: '#6e2130', crestB: '#2e5948',
    });
    this._buildMusicShopProps(-62.5, 46.5);
    this.lane._addFramedArt(-62.5, 2.5, 50.5, 2.1, 1.3, Math.PI, 'harbor');
    this.lane._addBarrelOrCrate(-57.8, 40.8, 'barrel');

    // Close narrow gap between the two West shops & outer ends
    this._col(-57.1, -53.9, 41.8, 51.2, 0, 8.5, true);
    this._col(-74.0, -67.9, 41.8, 51.2, 0, 8.5, true);

    // Side streetlamps, seating & flowering cherry blossom trees framing the Windmill Quarter
    this._addStreetLamp(-45.5, 35.1);
    this._addStreetLamp(-59.5, 35.1);
    this._addStreetLamp(-70.0, 24.4);
    this._addWoodenBench(-49.5, 37.8, 0, true);
    this._addWoodenBench(-55.8, 37.8, 0, true);
    this._addBlossomTree(-69.5, 21.0, 0xf4a4bf, 1.18);
    this._addBlossomTree(-44.0, 17.5, 0xf4a4bf, 1.05);
    this._addBlossomTree(-69.5, 38.0, 0x62a655, 1.08);
    this._addWoodenBench(-40.8, 38.0, 0, true);
    this.lane._addCafeTableSet(-41.0, 21.0, '#e0635a');
  }

  _buildWindmill(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const stone = this.pbr.dressedStone('#ded3bf', [3, 3]);
    const timber = this.pbr.halfTimberWall('#fff2d4', '#4d321f', [3, 2]);
    const capTile = this.pbr.roofTiles('#9e3c2d', [4, 2]);
    const darkOak = this.pbr.woodPlanks('#4f3320', [2, 1]);

    // Tapered octagonal stone lower tower & half-timber upper drum
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.4, 5.4, 8), stone);
    base.position.y = 2.7; base.castShadow = true; base.receiveShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.75, 0.4, 8), darkOak);
    belt.position.y = 5.4;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.55, 6.2, 8), timber);
    upper.position.y = 8.6; upper.castShadow = true; upper.receiveShadow = true;
    // Wooden observation balcony wrapping around the mid-section
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.2, 0.25, 8), darkOak);
    gallery.position.y = 5.55; gallery.castShadow = true;
    const rail = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.08, 6, 16), darkOak);
    rail.rotation.x = Math.PI / 2; rail.position.y = 6.3;
    // Conical terracotta roof cap + brass finial
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.35, 3.6, 8), capTile);
    cap.position.y = 13.4; cap.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), this.pbr.brass());
    finial.position.y = 15.35;
    // Wooden door facing south plaza + stone doorstep stairs + leaning carved millstone + flour sacks
    this._box(1.5, 2.4, 0.22, darkOak, 0, 1.2, 4.08, { cast: true, parent: g });
    this._box(1.8, 0.24, 0.32, stone, 0, 2.5, 4.05, { parent: g });
    this._box(2.1, 0.18, 0.8, stone, 0, 0.09, 4.45, { recv: true, parent: g });
    this._box(1.8, 0.16, 0.52, stone, 0, 0.26, 4.28, { recv: true, parent: g });
    const millstone = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 18), stone);
    millstone.rotation.x = Math.PI / 2 - 0.18; millstone.position.set(2.45, 0.9, 4.15); millstone.castShadow = true;
    const msHole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 12), darkOak);
    msHole.rotation.x = Math.PI / 2 - 0.18; msHole.position.set(2.45, 0.9, 4.15);
    g.add(millstone, msHole);
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.92 });
    for (const sx of [-1.45, -1.9, 1.5]) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), sackMat);
      sack.scale.set(0.85, 1.15, 0.78); sack.position.set(sx, 0.42, 3.9); sack.castShadow = true;
      g.add(sack);
    }
    // 4 Rotating Wooden Lattice + Cream Cloth Sails facing south toward Marigold Lane!
    const sails = new THREE.Group();
    sails.position.set(0, 10.6, 3.45);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.75, 12), darkOak);
    hub.rotation.x = Math.PI / 2;
    const brassCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), this.pbr.brass());
    brassCap.position.z = 0.4;
    const clothMat = this.pbr.fabric('#faf2de');
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 6.9, 0.16), darkOak);
      spar.position.y = 3.45; spar.castShadow = true;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 5.4, 0.04), clothMat);
      cloth.position.set(0.68, 4.05, 0.04); cloth.castShadow = true;
      arm.add(spar, cloth);
      for (let r = 0; r < 6; r++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.09), darkOak);
        rib.position.set(0.64, 1.55 + r * 0.96, 0.06);
        arm.add(rib);
      }
      sails.add(arm);
    }
    sails.add(hub, brassCap);
    g.add(base, belt, upper, gallery, rail, cap, finial, sails);
    this.windmillSails = sails;
    this.root.add(g);
    this._col(x - 4.3, x + 4.3, z - 4.3, z + 4.3, 0, 12.0, true, 'windmill_tower');
  }

  _buildMarketStall(x, z, colA, colB, label, itemColors) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const wood = this.pbr.woodPlanks('#7d5232', [2, 1]);
    // Counter & corner posts
    this._box(3.6, 0.95, 1.45, wood, 0, 0.48, 0, { cast: true, parent: g });
    for (const px of [-1.68, 1.68]) {
      for (const pz of [-0.62, 0.62]) {
        this._box(0.12, 2.6, 0.12, wood, px, 1.3, pz, { cast: true, parent: g });
      }
    }
    // Striped canvas awning pitched toward the plaza
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * 32, 0, 32, 64);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(tex);
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.1, 2.15),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 })
    );
    canopy.position.set(0, 2.62, 0.12); canopy.rotation.x = 0.2; canopy.castShadow = true;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.44),
      this.pbr.signTexture(label, { bg: colA, fg: '#fff6e5', border: '#f0cf82', width: 384, height: 72 })
    );
    banner.position.set(0, 0.56, 0.75);
    g.add(canopy, banner);
    // Colorful crates of fruit/bread atop counter
    for (let i = 0; i < 3; i++) {
      const cx = -1.05 + i * 1.05;
      this._box(0.84, 0.18, 0.78, this.pbr.woodPlanks('#9e7246', [1, 1]), cx, 1.04, 0.08, { parent: g });
      const m = new THREE.MeshStandardMaterial({ color: itemColors[i % itemColors.length], roughness: 0.62 });
      for (const ox of [-0.2, 0, 0.2]) {
        for (const oz of [-0.16, 0.14]) {
          const item = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), m);
          item.position.set(cx + ox, 1.18, 0.08 + oz);
          g.add(item);
        }
      }
    }
    this.root.add(g);
    this._col(x - 1.9, x + 1.9, z - 0.9, z + 0.9, 0, 1.5, false);
  }

  _buildToyShopProps(cx, cz) {
    const oak = this.pbr.woodPlanks('#8a5e3b', [2, 1]);
    // Rug + central wooden train display table
    this._box(5.4, 0.03, 3.6, this.pbr.fabric('#3e7ea6'), cx, 0.02, cz);
    this._box(3.4, 0.78, 1.8, oak, cx, 0.39, cz + 0.3, { cast: true });
    // Mini circular track + animated rolling red toy train engine + tender car!
    const track = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 6, 24), this.pbr.darkIron());
    track.rotation.x = Math.PI / 2; track.position.set(cx, 0.82, cz + 0.3);
    this.root.add(track);
    const trainGrp = new THREE.Group();
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.18), new THREE.MeshStandardMaterial({ color: 0xd93848, roughness: 0.4 }));
    eng.position.y = 0.11; eng.castShadow = true;
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), this.pbr.brass());
    stack.position.set(0.1, 0.24, 0);
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0xf5be38, roughness: 0.45 }));
    car.position.set(-0.34, 0.08, 0);
    trainGrp.add(eng, stack, car);
    trainGrp.position.set(cx + 0.68, 0.82, cz + 0.3);
    this.root.add(trainGrp);
    this.toyTrain = trainGrp;
    this.toyTrainCenter = { x: cx, z: cz + 0.3, r: 0.68 };
    this._col(cx - 1.8, cx + 1.8, cz - 0.7, cz + 1.3, 0, 1.0, false);

    // Colorful stacked toy blocks & miniature dollhouses on back shelving
    this._box(7.2, 2.35, 0.56, oak, cx, 1.18, cz + 3.6);
    const bCols = [0xe04863, 0xf5be38, 0x45a373, 0x4d92d6, 0x9b6ed1];
    for (let i = 0; i < 6; i++) {
      this._box(0.46, 0.46, 0.42, new THREE.MeshStandardMaterial({ color: bCols[i % bCols.length], roughness: 0.5 }), cx - 2.3 + i * 0.92, 1.48, cz + 3.56, { cast: true });
    }
    // Two cute miniature painted dollhouses flanking back shelf
    for (const [dx, col, roof] of [[-2.9, 0xf4a4bf, 0x6e3554], [2.9, 0x8cbce6, 0xc95738]]) {
      this._box(0.95, 0.95, 0.65, new THREE.MeshStandardMaterial({ color: col, roughness: 0.58 }), cx + dx, 2.75, cz + 3.58, { cast: true });
      const dhRoof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 4), new THREE.MeshStandardMaterial({ color: roof, roughness: 0.65 }));
      dhRoof.rotation.y = Math.PI / 4; dhRoof.position.set(cx + dx, 3.45, cz + 3.58);
      this.root.add(dhRoof);
    }
    // Teddy-bear shelf on west interior wall
    this._box(0.5, 1.6, 2.8, oak, cx - 4.85, 0.8, cz + 0.8);
    const bearMat = new THREE.MeshStandardMaterial({ color: 0xb07c4e, roughness: 0.88 });
    for (let i = 0; i < 3; i++) {
      const bz = cz + 0.0 + i * 0.85;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), bearMat);
      body.position.set(cx - 4.78, 1.78, bz);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bearMat);
      head.position.set(cx - 4.78, 2.02, bz);
      this.root.add(body, head);
    }
    // Hanging colorful paper hot-air balloons beneath ceiling rafters!
    for (const [bx, bz, col] of [[-2.1, -0.4, 0xf27d9e], [1.9, 0.6, 0x5aa6d9], [0, -1.6, 0xf5be38]]) {
      const bal = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 }));
      bal.position.set(cx + bx, 3.35, cz + bz);
      const bsk = this._box(0.16, 0.14, 0.16, oak, cx + bx, 2.88, cz + bz);
      void bsk;
      this.root.add(bal);
    }
    // Brass cash register + A-frame sidewalk board outside Toy Shop
    this._box(0.55, 0.44, 0.42, this.pbr.brass(), cx + 3.4, 1.12, cz + 2.5);
    this._box(1.1, 0.9, 0.72, oak, cx + 3.4, 0.45, cz + 2.5, { cast: true });
    this._addSidewalkAFrame(cx - 2.9, cz - 5.7, 0.18, 'TOY SHOP', 'Trains, Dollhouses & Gifts', '#5a3470');
    // Painted wooden rocking horse beside counter
    const hx = cx + 3.4; const hz = cz - 0.6;
    this._box(0.35, 0.45, 0.95, new THREE.MeshStandardMaterial({ color: 0xf4e8d2, roughness: 0.55 }), hx, 0.72, hz, { cast: true });
    this._box(0.24, 0.42, 0.32, new THREE.MeshStandardMaterial({ color: 0xd9544d, roughness: 0.5 }), hx, 1.08, hz - 0.34, { cast: true });
    this._box(0.14, 0.12, 1.4, new THREE.MeshStandardMaterial({ color: 0x3b6e9c, roughness: 0.55 }), hx, 0.14, hz);
  }

  _buildMusicShopProps(cx, cz) {
    // Rich crimson rug + ebony upright grand piano (interactive — Press E to play chords!)
    this._box(5.6, 0.03, 3.8, this.pbr.fabric('#782235'), cx, 0.02, cz);
    const ebony = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.25, metalness: 0.2 });
    const ivory = new THREE.MeshStandardMaterial({ color: 0xfbf7eb, roughness: 0.35 });
    this._box(2.4, 1.25, 1.0, ebony, cx - 2.1, 0.63, cz + 2.8, { cast: true });
    this._box(2.2, 0.16, 0.38, ivory, cx - 2.1, 0.76, cz + 2.25);
    this._box(0.95, 0.52, 0.45, ebony, cx - 2.1, 0.26, cz + 1.45);
    this._col(cx - 3.4, cx - 0.8, cz + 2.0, cz + 3.4, 0, 1.4, false);

    // Warm arched acoustic wood slats paneling behind violin rack
    const slatWood = this.pbr.woodPlanks('#6e482b', [3, 2]);
    this._box(4.6, 2.8, 0.12, slatWood, cx + 1.6, 1.7, cz + 3.92);
    // Wall violin display rack with 3 warm amber wooden violins
    this._box(4.2, 0.18, 0.24, this.pbr.brass(), cx + 1.6, 1.95, cz + 3.8);
    const violMat = new THREE.MeshStandardMaterial({ color: 0xb8682e, roughness: 0.38 });
    for (let i = 0; i < 3; i++) {
      const vx = cx + 0.6 + i * 1.05;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 12), violMat);
      body.rotation.x = Math.PI / 2; body.position.set(vx, 1.68, cz + 3.74);
      this._box(0.06, 0.55, 0.06, ebony, vx, 2.08, cz + 3.76);
      this.root.add(body);
    }
    // Standing wooden Cello & gleaming Brass Trumpet on floor stands
    const cello = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.18, 12), violMat);
    cello.rotation.x = Math.PI / 2; cello.position.set(cx + 3.8, 0.88, cz + 0.5); cello.castShadow = true;
    const cNeck = this._box(0.07, 0.95, 0.07, ebony, cx + 3.8, 1.55, cz + 0.52);
    void cNeck;
    this.root.add(cello);
    const trumpet = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 12), this.pbr.brass());
    trumpet.rotation.z = -Math.PI * 0.42; trumpet.position.set(cx + 2.8, 1.25, cz - 0.8);
    this._box(0.08, 1.15, 0.08, this.pbr.darkIron(), cx + 2.8, 0.58, cz - 0.8);
    this.root.add(trumpet);
    // Velvet listening armchair & sheet music stack
    const velvet = this.pbr.fabric('#6e2130');
    this._box(1.1, 0.44, 0.98, velvet, cx - 3.6, 0.32, cz - 0.9, { cast: true });
    this._box(1.1, 0.85, 0.22, velvet, cx - 3.6, 0.72, cz - 1.32);
    this._box(0.45, 0.12, 0.32, new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.75 }), cx + 1.2, 1.25, cz);
    // Brass music stand + A-frame sidewalk board outside
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 1.15, 8), this.pbr.brass());
    stand.position.set(cx + 1.2, 0.58, cz);
    const plate = this._box(0.65, 0.42, 0.04, this.pbr.woodPlanks('#6e482b', [1, 1]), cx + 1.2, 1.18, cz);
    plate.rotation.x = -0.35;
    this.root.add(stand);
    this._addSidewalkAFrame(cx + 2.8, cz - 5.7, -0.15, 'VIOLIN SHOP', 'Play Piano Inside · Press E', '#6e2130');
  }

  // ---------------------------------------------------------------------------
  // 2. EAST CANAL PROMENADE & BRIDGE DISTRICT (x: 38..77, z: 12..52)
  // ---------------------------------------------------------------------------
  _buildEastCanalDistrict() {
    // Extended warm sandstone West Quay promenade (x: 38..54, z: 16..42)
    const quayMat = this.pbr.footpathFlagstone([7, 7], '#b98f69');
    const westQuay = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.18, 36.0), quayMat);
    westQuay.position.set(46.0, -0.09, 34.0); westQuay.receiveShadow = true;
    this.root.add(westQuay);

    // East Bank promenade along colorful Burano/Nyhavn rowhouses (x: 66..71, z: -2..54)
    const eastQuay = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.18, 56.0), this.pbr.footpathFlagstone([4, 12], '#c29972'));
    eastQuay.position.set(71.5, -0.09, 26.0); eastQuay.receiveShadow = true;
    this.root.add(eastQuay);

    // Sector signpost beside Village Fountain
    this._addSectorSign(38.8, 25.0, -Math.PI / 2, 'CANAL PROMENADE', 'BRIDGE · GELATO · ROWHOUSES', '#1e5b6e', '#faf2d9');

    // Sparkling Turquoise European Canal (x: 54..66, z: -4..60) sitting cleanly above farGround apron
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 68),
      this.pbr.canalWater([2, 10])
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(60.0, -0.05, 28.0);
    water.receiveShadow = true;
    this.root.add(water);

    // Carved limestone quay embankment walls flanking canal water
    const wallStone = this.pbr.dressedStone('#c9bfa8', [14, 1]);
    this._box(0.55, 0.52, 68, wallStone, 54.0, -0.1, 28.0);
    this._box(0.55, 0.52, 68, wallStone, 66.0, -0.1, 28.0);
    // Low cast-iron mooring bollards along both stone quays
    const iron = this.pbr.darkIron();
    for (let bz = 14; bz <= 48; bz += 6.5) {
      if (bz > 25 && bz < 35) continue;
      for (const bx of [53.6, 66.4]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.62, 10), iron);
        bol.position.set(bx, 0.31, bz); bol.castShadow = true;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), this.pbr.brass());
        cap.position.set(bx, 0.65, bz);
        this.root.add(bol, cap);
      }
    }

    // Two colorful painted wooden canal boats gently bobbing in the turquoise canal!
    this._addCanalBoat(58.4, 19.5, '#c42d3e', '#fff4d6', 0.06);
    this._addCanalBoat(61.8, 41.0, '#28669c', '#f5cf58', Math.PI - 0.08);

    // Walkable Arched Sandstone Canal Bridge (x: 52..68, z: 26..34)
    this._buildCanalBridge();

    // 5 Colorful Burano / Nyhavn Stepped-Gable Canal Rowhouses (East Bank, x: 69..76)
    const rowSpecs = [
      { z: 15.0, col: '#f28b50', roof: '#4e5c6b', shut: '#1e5b6e', fl: [0xf5be38, 0xfff8ec] },
      { z: 22.2, col: '#58b8b0', roof: '#9e3e2d', shut: '#c42d3e', fl: [0xe8486c, 0xf5be38] },
      { z: 29.8, col: '#f5d464', roof: '#5e3547', shut: '#2859a8', fl: [0xe04863, 0x9b6ed1] },
      { z: 37.4, col: '#e87a9e', roof: '#2d586e', shut: '#2d6e4e', fl: [0xf5cf58, 0xfff8ec] },
      { z: 45.0, col: '#6ba7d9', roof: '#b8402e', shut: '#d99b26', fl: [0xe85a98, 0xf5be38] },
    ];
    rowSpecs.forEach((s, i) => {
      this._buildCanalRowhouse(72.8, s.z, 7.0, 6.8, 9.2 + (i % 2) * 1.4, s.col, s.roof, s.shut, s.fl);
    });
    this._col(69.1, 76.8, 11.0, 49.0, 0, 12.0, true, 'canal_rowhouses');
    // Waterfront bistro parasol tables on East Bank terrace overlooking the canal!
    this.lane._addCafeTableSet(67.6, 22.2, '#e8486c');
    this.lane._addCafeTableSet(67.6, 37.4, '#28669c');

    // Explorable Shop 3: Harbor Gelato & Espresso (x: 42..52, z: 42..50)
    this.lane._buildShopShell({
      x0: 42, x1: 52, z0: 42, z1: 50, doorX: 47.0, doorW: 2.5,
      floorMat: this.pbr.lobbyMarble([4, 4]),
      lowerMat: this.pbr.plasterWall('#63c2b5', [2, 1], 0.8),
      upperMat: this.pbr.halfTimberWall('#fff5e6', '#563c2d', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#fff5e6', '#563c2d', [1, 1]),
      tileMat: this.pbr.roofTiles('#c95738', [4, 3]),
      facing: 'north', name: 'HARBOR GELATO', sub: 'SCOOPS & ESPRESSO', signBg: '#1e6e68',
      awning: ['#e85a8c', '#fff8ec'], dormer: false, chimney: true, shutterHex: '#e85a8c',
      flowerHexes: [0xf27d9e, 0xf5be38, 0xfff8ec], doorHex: '#1e6e68',
      customWinMat: this.pbr.extraShopWindow('gelato'),
      frescoAccent: '#e85a8c', crestA: '#1e6e68', crestB: '#e85a8c',
    });
    this._buildGelatoProps(47.0, 46.0);
    this.lane._addFramedArt(47.0, 2.5, 49.5, 2.1, 1.3, Math.PI, 'bakery');
    this.lane._addCafeTableSet(44.2, 40.2, '#63c2b5');
    this.lane._addCafeTableSet(49.8, 40.2, '#e85a8c');
    this._addStreetLamp(42.5, 25.0);
    this._addStreetLamp(42.5, 35.0);
    this._addBlossomTree(41.5, 19.2, 0x62a655, 1.0);

    // Prevent players falling into canal water EXCEPT across the walkable bridge (z: 26.2..33.8)
    this._col(53.7, 66.3, -4.0, 26.1, 0, 2.5, false, 'canal_water_n');
    this._col(53.7, 66.3, 33.9, 60.0, 0, 2.5, false, 'canal_water_s');
    // Close narrow gaps around Gelato Shop
    this._col(38.2, 42.1, 41.8, 51.0, 0, 8.5, true);
    this._col(51.9, 54.0, 41.8, 51.0, 0, 8.5, true);
  }

  _buildCanalBridge() {
    const stone = this.pbr.dressedStone('#dfd4be', [4, 2]);
    const trim = this.pbr.dressedStone('#c4b49a', [3, 1]);
    const segs = 12;
    for (let i = 0; i < segs; i++) {
      const x0 = 52.0 + (i / segs) * 16.0;
      const x1 = 52.0 + ((i + 1) / segs) * 16.0;
      const xm = (x0 + x1) * 0.5;
      const t = (xm - 60.0) / 8.0;
      const h = Math.max(0, (1 - t * t) * 1.05);
      // Deck slab
      this._box(1.5, 0.36, 8.2, stone, xm, h - 0.14, 30.0, { cast: true, recv: true });
      // Parapet side walls
      this._box(1.48, 1.02, 0.42, trim, xm, h + 0.52, 26.1, { cast: true });
      this._box(1.48, 1.02, 0.42, trim, xm, h + 0.52, 33.9, { cast: true });
    }
    // Bridge corner stone piers + wrought-iron lamps + flower boxes
    const iron = this.pbr.darkIron();
    const petalCols = [0xe8486c, 0xf5be38, 0xfff8ec];
    for (const bx of [52.2, 67.8]) {
      for (const bz of [26.1, 33.9]) {
        this._box(0.85, 1.45, 0.85, trim, bx, 0.72, bz, { cast: true });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), this.pbr.brass());
        orb.position.set(bx, 1.58, bz);
        this.root.add(orb);
      }
    }
    for (const bz of [26.1, 33.9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 8), iron);
      pole.position.set(60.0, 2.55, bz); pole.castShadow = true;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), this.pbr.glass(0xebf4fa, 0.35));
      globe.position.set(60.0, 4.15, bz);
      this.root.add(pole, globe);
      // Colorful flower box crowning arch peak
      this._box(2.2, 0.28, 0.42, this.pbr.woodPlanks('#633e28', [1, 1]), 60.0, 2.15, bz);
      for (let i = 0; i < 6; i++) {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          new THREE.MeshStandardMaterial({ color: petalCols[i % 3], roughness: 0.68 })
        );
        fl.position.set(59.1 + i * 0.36, 2.38, bz);
        this.root.add(fl);
      }
    }
    // Hanging flower baskets along exterior bridge parapets + shoreline stone steps
    for (const bx of [56.0, 64.0]) {
      this.lane._addHangingFlowerBasket(bx, 1.45, 25.85, Math.PI, petalCols);
      this.lane._addHangingFlowerBasket(bx, 1.45, 34.15, 0, petalCols);
    }
    // Cobblestone shoreline steps dipping down beside the quay
    for (let s = 0; s < 3; s++) {
      this._box(1.1, 0.14, 2.2, stone, 54.45 + s * 0.4, -0.02 - s * 0.08, 22.8, { recv: true });
    }
    // Swaying colorful laundry lines strung high across the canal (authentic Italian/Burano touch!)
    const lineColors = [0xf27d9e, 0xfff8ec, 0x8cbce6, 0xf5cf58, 0x7cc09e];
    for (const lz of [17.5, 42.5]) {
      this._box(15.2, 0.04, 0.04, this.pbr.darkIron(), 61.5, 7.6, lz);
      for (let i = 0; i < 6; i++) {
        const cloth = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.45 + (i % 2) * 0.35, 0.04),
          this.pbr.fabric(lineColors[(i + (lz > 25 ? 2 : 0)) % lineColors.length])
        );
        cloth.position.set(56.0 + i * 2.1, 6.75, lz);
        cloth.castShadow = true;
        this.root.add(cloth);
        this.laundrySheets.push(cloth);
      }
    }
    // Mooring ropes tying both boats cleanly to the West & East quay bollards
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb09368, roughness: 0.9 });
    for (const [x0, z0, x1, z1] of [[53.6, 20.5, 57.6, 19.5], [66.4, 39.5, 62.5, 41.0]]) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const rope = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.045), ropeMat);
      rope.position.set((x0 + x1) * 0.5, 0.38, (z0 + z1) * 0.5);
      rope.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      this.root.add(rope);
    }
    // Bridge parapet colliders
    this._col(52.0, 68.0, 25.8, 26.3, 0, 2.2, false);
    this._col(52.0, 68.0, 33.7, 34.2, 0, 2.2, false);
  }

  _addCanalBoat(x, z, hullHex, stripeHex, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0.04, z);
    g.rotation.y = yaw;
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.62, 5.2),
      new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.48 })
    );
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.8, 4), new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.48 }));
    bow.rotation.set(-Math.PI / 2, Math.PI / 4, 0); bow.position.set(0, 0.04, -3.45); bow.scale.set(1, 1, 0.42);
    const stern = bow.clone(); stern.rotation.x = Math.PI / 2; stern.position.z = 3.45;
    const deck = this._box(1.78, 0.14, 4.5, this.pbr.woodPlanks('#9e6e42', [2, 2]), 0, 0.32, 0, { parent: g });
    const trim = this._box(2.22, 0.12, 5.26, new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.55 }), 0, 0.25, 0, { parent: g });
    // Mini striped sun canopy
    for (const px of [-0.72, 0.72]) {
      for (const pz of [-1.0, 1.0]) {
        this._box(0.06, 1.35, 0.06, this.pbr.brass(), px, 0.98, pz, { parent: g });
      }
    }
    this._box(1.72, 0.1, 2.3, this.pbr.fabric(hullHex), 0, 1.66, 0, { cast: true, parent: g });
    void deck; void trim;
    g.add(hull, bow, stern);
    this.root.add(g);
    this.canalBoats.push({ g, baseY: 0.04, phase: z * 0.4 });
  }

  _buildCanalRowhouse(x, z, w, d, h, plasterHex, roofHex, shutterHex, flowerHexes) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const wall = this.pbr.plasterWall(plasterHex, [2, 2], 0.78);
    const stone = this.pbr.dressedStone('#ded4c2', [2, 1]);
    this._box(w, h, d, wall, 0, h * 0.5, 0, { cast: true, parent: g });
    this._box(w + 0.16, 0.65, d + 0.16, stone, 0, 0.32, 0, { parent: g });
    // Characteristic Dutch/Burano stepped gable facade facing west over the canal!
    for (let s = 0; s < 3; s++) {
      this._box(0.58, 0.85, d - s * 1.6, wall, -w * 0.5 + 0.22, h + 0.42 + s * 0.82, 0, { cast: true, parent: g });
      this._box(0.72, 0.16, d - s * 1.6 + 0.18, stone, -w * 0.5 + 0.22, h + 0.88 + s * 0.82, 0, { parent: g });
    }
    // Roof behind gable
    this._box(w - 0.6, 2.0, d * 0.68, this.pbr.roofTiles(roofHex, [3, 2]), 0.3, h + 1.0, 0, { cast: true, parent: g });
    // Arched door & colorful shuttered windows facing west (-X)
    this.lane._addArchDoorway(x - w * 0.5 - 0.06, 0, z, 1.55, 2.45, -Math.PI / 2, shutterHex, '');
    for (const wy of [4.2, 6.9]) {
      if (wy < h - 0.9) {
        this.lane._addShutteredWindow(x - w * 0.5 - 0.05, wy, z - 1.5, 1.25, 1.45, -Math.PI / 2, shutterHex, flowerHexes);
        this.lane._addShutteredWindow(x - w * 0.5 - 0.05, wy, z + 1.5, 1.25, 1.45, -Math.PI / 2, shutterHex, flowerHexes);
      }
    }
    this.lane._addJulietBalcony(x - w * 0.5 - 0.05, 3.35, z, 1.8, -Math.PI / 2);
    // Enamel European house-number plaque beside canal door
    const num = String(10 + Math.round((z - 12) * 0.4));
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), this.pbr.houseNumberPlaque(num, '#1e3a5f'));
    plaque.rotation.y = -Math.PI / 2;
    plaque.position.set(x - w * 0.5 - 0.08, 2.25, z + 1.25);
    this.root.add(plaque);
    this.root.add(g);
  }

  _buildGelatoProps(cx, cz) {
    const marble = this.pbr.lobbyMarble([3, 1]);
    // Pastel checkered tiled backsplash along back wall
    this._box(7.8, 2.3, 0.12, this.pbr.tiledBacksplash('#d9f2ee', '#f2a2b8', [5, 2]), cx, 1.95, cz + 3.46);
    // Framed Artisan Gelato flavor chalkboard menu!
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.25), this.pbr.gelatoMenuBoard());
    menu.rotation.y = Math.PI;
    menu.position.set(cx, 2.45, cz + 3.38);
    this.root.add(menu);

    // Curved gelato display bar with 6 rainbow scoop tubs + glass sneeze-guard dome!
    this._box(5.2, 0.96, 1.3, this.pbr.plasterWall('#f2a2b8', [2, 1], 0.72), cx, 0.48, cz + 1.4, { cast: true });
    this._box(5.4, 0.08, 1.5, marble, cx, 1.0, cz + 1.4);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.46, 0.72), this.pbr.glass(0xeaf8fc, 0.25));
    guard.position.set(cx - 0.15, 1.28, cz + 1.4);
    this.root.add(guard);
    const scoops = [0xf27d9e, 0x7cc09e, 0xf5d473, 0x8cbce6, 0xc5a8de, 0xf29263];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 10),
        new THREE.MeshStandardMaterial({ color: scoops[i], roughness: 0.45 })
      );
      s.position.set(cx - 1.85 + i * 0.74, 1.12, cz + 1.4);
      this.root.add(s);
    }
    // Waffle cone jar + brass espresso urn + vintage hanging scale
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.45, 10), this.pbr.glass(0xf5ecdc, 0.35));
    jar.position.set(cx - 2.35, 1.25, cz + 1.35);
    const coneTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 10), new THREE.MeshStandardMaterial({ color: 0xd9a15b, roughness: 0.85 }));
    coneTop.rotation.x = Math.PI; coneTop.position.set(cx - 2.35, 1.52, cz + 1.35);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 12), this.pbr.brass());
    urn.position.set(cx + 2.1, 1.36, cz + 1.4);
    const scaleDish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.08, 12), this.pbr.brass());
    scaleDish.position.set(cx + 1.5, 2.35, cz + 1.4);
    this.root.add(jar, coneTop, urn, scaleDish);
    this._addSidewalkAFrame(cx + 2.8, cz - 5.2, 0.18, 'GELATO BAR', 'Free Birthday Scoop · Press E', '#1e6e68');
    this._col(cx - 2.7, cx + 2.7, cz + 0.65, cz + 2.15, 0, 1.4, false);
  }

  // ---------------------------------------------------------------------------
  // 3. NORTH-EAST VINEYARD & ROSE GAZEBO PARK (x: 36..54, z: -21..18)
  // ---------------------------------------------------------------------------
  _buildVineyardPark() {
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 39),
      this.pbr.meadowGrass([10, 10])
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(56.0, -0.02, -2.5);
    grass.receiveShadow = true;
    this.root.add(grass);

    // Warm gravel promenade path connecting East Quay (z = 18) cleanly north to the Gazebo!
    const pathMat = this.pbr.footpathFlagstone([3, 8], '#c9a984');
    const path = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 28.0), pathMat);
    path.position.set(45.2, 0.01, 4.0); path.receiveShadow = true;
    this.root.add(path);

    // White-and-Timber Octagonal Gazebo Bandstand at (45.2, -5.0)
    const gx = 45.2; const gz = -5.0;
    const gg = new THREE.Group();
    gg.position.set(gx, 0, gz);
    const whiteWood = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.58 });
    const tealRoof = this.pbr.roofTiles('#2f6e78', [4, 2]);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.45, 0.42, 8), this.pbr.dressedStone('#ded4c2', [3, 1]));
    deck.position.y = 0.21; deck.receiveShadow = true; deck.castShadow = true;
    gg.add(deck);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = Math.cos(a) * 3.6;
      const pz = Math.sin(a) * 3.6;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 10), whiteWood);
      col.position.set(px, 2.2, pz); col.castShadow = true;
      gg.add(col);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.16, 8, 8), whiteWood);
    ring.rotation.x = Math.PI / 2; ring.position.y = 4.0;
    const dome = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.9, 8), tealRoof);
    dome.position.y = 5.45; dome.castShadow = true;
    const spire = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), this.pbr.brass());
    spire.position.y = 7.05;
    // Spinning brass weathervane arrow crowning the Gazebo teal dome!
    const vane = new THREE.Group();
    vane.position.y = 7.62;
    const vRod = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.06), this.pbr.brass());
    const vHead = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), this.pbr.brass());
    vHead.rotation.z = -Math.PI / 2; vHead.position.x = 0.82;
    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.04), this.pbr.brass());
    vTail.position.x = -0.68;
    vane.add(vRod, vHead, vTail);
    this.weathervane = vane;
    gg.add(ring, dome, spire, vane);
    this.root.add(gg);

    // Rose & Wisteria Vine Arbor framing park entrance at z = 12.2
    const arbor = new THREE.Group();
    arbor.position.set(45.2, 0, 12.2);
    const beamMat = this.pbr.woodPlanks('#593b28', [2, 1]);
    for (const ax of [-2.4, 2.4]) {
      this._box(0.22, 3.4, 0.22, beamMat, ax, 1.7, -0.7, { cast: true, parent: arbor });
      this._box(0.22, 3.4, 0.22, beamMat, ax, 1.7, 0.7, { cast: true, parent: arbor });
    }
    for (let rz = -0.8; rz <= 0.8; rz += 0.4) {
      this._box(5.4, 0.16, 0.14, beamMat, 0, 3.4, rz, { cast: true, parent: arbor });
    }
    const wisteria = new THREE.MeshStandardMaterial({ color: 0x9b6ed1, roughness: 0.78 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x3b8042, roughness: 0.85 });
    for (let i = 0; i < 14; i++) {
      const fx = -2.3 + i * 0.35;
      const cluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), i % 2 === 0 ? wisteria : leaf);
      cluster.position.set(fx, 3.48 + (i % 3) * 0.12, (i % 2 === 0 ? 0.4 : -0.4));
      arbor.add(cluster);
    }
    this.root.add(arbor);

    // Grapevine Trellis Rows lining the Vineyard Park
    for (const vz of [-15.5, -12.0]) {
      this._box(9.5, 0.12, 0.12, beamMat, 45.2, 1.65, vz);
      for (const vx of [40.8, 45.2, 49.6]) {
        this._box(0.14, 1.9, 0.14, beamMat, vx, 0.95, vz, { cast: true });
      }
      for (let i = 0; i < 10; i++) {
        const vx = 41.2 + i * 0.88;
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), leaf);
        bush.position.set(vx, 1.45, vz); bush.castShadow = true;
        this.root.add(bush);
      }
      this._col(40.4, 50.0, vz - 0.5, vz + 0.5, 0, 2.0, false);
    }

    // Cypress trees, benches & circular rose flowerbeds
    for (const [cx, cz] of [[38.8, 5.2], [51.2, 4.5], [38.5, -8.5], [51.2, -9.0], [71.0, -4.0], [71.0, 5.5]]) {
      const cy = new THREE.Group(); cy.position.set(cx, 0, cz);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 8), beamMat);
      tr.position.y = 0.7;
      const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.6, 8), new THREE.MeshStandardMaterial({ color: 0x2e5938, roughness: 0.88 }));
      foliage.position.y = 3.8; foliage.castShadow = true;
      cy.add(tr, foliage);
      this.root.add(cy);
    }
    this._addWoodenBench(41.2, 2.2, Math.PI / 2, true);
    this._addWoodenBench(49.2, 2.2, -Math.PI / 2, true);
    this._addRoseBed(40.8, 8.2);
    this._addRoseBed(49.6, 8.2);
    this._addSectorSign(41.8, 15.2, 0, 'VINEYARD PARK', 'ROSE GAZEBO & ARBOR', '#2e6e4e', '#fff6dc');
  }

  _addRoseBed(x, z) {
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.48, 0.28, 12), this.pbr.dressedStone('#ded4c2', [2, 1]));
    curb.position.set(x, 0.14, z); curb.castShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.29, 12), new THREE.MeshStandardMaterial({ color: 0x453224, roughness: 0.96 }));
    soil.position.set(x, 0.15, z);
    this.root.add(curb, soil);
    const cols = [0xe8486c, 0xf592ab, 0xf5cf58, 0xfff8ec];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.66 })
      );
      b.position.set(x + Math.cos(a) * 0.72, 0.38, z + Math.sin(a) * 0.72);
      this.root.add(b);
    }
    this._col(x - 1.4, x + 1.4, z - 1.4, z + 1.4, 0, 0.8, false);
  }

  // ---------------------------------------------------------------------------
  // 4. SOUTH FESTIVAL CAROUSEL SQUARE (x: -36..30, z: 54..79)
  // ---------------------------------------------------------------------------
  _buildFestivalSquare() {
    // Wide cobblestone south avenue leading directly down beside Clara Books (x: -35..-24.2)
    const ave = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 22.0),
      this.pbr.cobblestoneLane([3, 6], '#756657')
    );
    ave.rotation.x = -Math.PI / 2;
    ave.position.set(-29.6, -0.01, 47.0); ave.receiveShadow = true;
    this.root.add(ave);

    // Grand circular-feel terracotta & granite Festival Square
    const sq = new THREE.Mesh(
      new THREE.PlaneGeometry(66.0, 26.0),
      this.pbr.footpathFlagstone([14, 6], '#c4966e')
    );
    sq.rotation.x = -Math.PI / 2;
    sq.position.set(-3.0, -0.012, 66.5); sq.receiveShadow = true;
    this.root.add(sq);

    // Decorative cobblestone ring around the Birthday Carousel
    const ringFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 8.6, 0.04, 24),
      this.pbr.cobblestoneLane([4, 4], '#807060')
    );
    ringFloor.position.set(-4.0, 0.0, 66.5); ringFloor.receiveShadow = true;
    this.root.add(ringFloor);

    this._addSectorSign(-25.8, 55.6, 0, 'FESTIVAL SQUARE', 'CAROUSEL & CELEBRATION TENTS', '#a8293b', '#f7d98a');

    // Animated Spinning Birthday Carousel Pavilion centered at (-4.0, 66.5)
    this._buildBirthdayCarousel(-4.0, 66.5);

    // 4 Colorful Medieval Festival Tents framing the square
    this._buildFestivalTent(-22.5, 63.0, '#2859a8', '#fff6e0', 'CAKE & TREATS');
    this._buildFestivalTent(-22.5, 72.8, '#2e7a52', '#fff6e0', 'PRIZES & GAMES');
    this._buildFestivalTent(14.5, 63.0, '#c42d3e', '#fff6e0', 'LEMONADE BAR');
    this._buildFestivalTent(14.5, 72.8, '#d99b26', '#fff6e0', 'FLOWER MARKET');

    // Festive pennant bunting wires criss-crossing high above Festival Square!
    this._addBuntingLine(-24, 61, 14, 61, 6.2);
    this._addBuntingLine(-24, 72, 14, 72, 6.2);

    // Ornate Welcome Archway spanning the South Avenue entrance to Festival Square
    this._addFestivalWelcomeArch(-29.6, 54.0);
    // Long wooden banquet tables topped with mini cakes, lemonade pitchers & plates!
    this._addBanquetTable(-12.0, 62.5);
    this._addBanquetTable(4.2, 62.5);
    // Festive balloon bouquets tied to all 4 festival tent corners!
    for (const [tx, tz] of [[-20.1, 60.9], [-20.1, 70.7], [12.1, 60.9], [12.1, 70.7]]) {
      this._addBalloonBouquet(tx, tz);
    }

    // Blossom trees, benches & lanterns framing the square
    this._addBlossomTree(-30.0, 74.0, 0xf4a4bf, 1.2);
    this._addBlossomTree(24.0, 62.0, 0xf4a4bf, 1.15);
    this._addBlossomTree(24.0, 73.5, 0x62a655, 1.15);
    this._addStreetLamp(-24.2, 46.5);
    this._addStreetLamp(-34.2, 46.5);
    this._addStreetLamp(-13.5, 66.5);
    this._addStreetLamp(5.5, 66.5);
    this._addWoodenBench(-4.0, 57.2, Math.PI, true);
    this._addWoodenBench(5.8, 75.0, 0, true);
    this._addWoodenBench(-13.8, 75.0, 0, true);
  }

  _addSidewalkAFrame(x, z, rotY, title, sub, accentHex) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const wood = this.pbr.woodPlanks('#5c3c24', [1, 1]);
    const boardMat = this.pbr.sidewalkBoard(title, sub, accentHex);
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.98, 0.06), wood);
    f1.position.set(0, 0.52, 0.12); f1.rotation.x = -0.18; f1.castShadow = true;
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.98, 0.06), wood);
    f2.position.set(0, 0.52, -0.12); f2.rotation.x = 0.18; f2.castShadow = true;
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.88), boardMat);
    p1.position.set(0, 0.52, 0.16); p1.rotation.x = -0.18;
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.88), boardMat);
    p2.position.set(0, 0.52, -0.16); p2.rotation.y = Math.PI; p2.rotation.x = -0.18;
    g.add(f1, f2, p1, p2);
    this.root.add(g);
  }

  _addFestivalWelcomeArch(x, z) {
    const wood = this.pbr.woodPlanks('#633e28', [2, 1]);
    this._box(0.45, 5.2, 0.45, wood, x - 4.8, 2.6, z, { cast: true });
    this._box(0.45, 5.2, 0.45, wood, x + 4.8, 2.6, z, { cast: true });
    this._box(10.6, 0.95, 0.35, this.pbr.fabric('#a8293b'), x, 5.15, z, { cast: true });
    const s1 = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 0.82),
      this.pbr.signTexture('FESTIVAL CAROUSEL SQUARE', { bg: '#a8293b', fg: '#fff6e0', sub: 'GAMES · MUSIC · BIRTHDAY TREATS', border: '#f0cf82', width: 640, height: 112 })
    );
    s1.position.set(x, 5.15, z + 0.2);
    const s2 = s1.clone(); s2.rotation.y = Math.PI; s2.position.z = z - 0.2;
    this.root.add(s1, s2);
  }

  _addBanquetTable(x, z) {
    const wood = this.pbr.woodPlanks('#8f5e36', [2, 1]);
    this._box(3.8, 0.1, 1.35, wood, x, 0.82, z, { cast: true });
    this._box(3.6, 0.12, 1.15, this.pbr.fabric('#faf2de'), x, 0.89, z);
    for (const lx of [-1.5, 1.5]) { this._box(0.14, 0.8, 0.9, wood, x + lx, 0.4, z); }
    // Mini birthday cakes & lemonade pitcher props
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.24, 14), new THREE.MeshStandardMaterial({ color: 0xf4a4bf, roughness: 0.5 }));
    cake.position.set(x, 1.07, z);
    const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0xf5d473, roughness: 0.35 }));
    pitcher.position.set(x + 1.1, 1.11, z);
    this.root.add(cake, pitcher);
    this._col(x - 2.0, x + 2.0, z - 0.8, z + 0.8, 0, 1.1, false);
  }

  _addBalloonBouquet(x, z) {
    const cols = [0xe03850, 0xf5be38, 0x28669c, 0x9b6ed1, 0xf27d9e];
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xd9d2c4 });
    for (let i = 0; i < 4; i++) {
      const ox = (i - 1.5) * 0.28;
      const oy = 3.25 + (i % 2) * 0.48;
      const oz = (i % 2 === 0 ? 0.18 : -0.18);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.32 }));
      b.scale.y = 1.18; b.position.set(x + ox, oy, z + oz);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.015, oy - 1.2, 0.015), stringMat);
      st.position.set(x + ox * 0.4, 1.2 + (oy - 1.2) * 0.5, z + oz * 0.4);
      this.root.add(b, st);
    }
  }

  _buildBirthdayCarousel(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const gold = this.pbr.brass();
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.44, 12), this.pbr.woodPlanks('#8f5e36', [3, 3]));
    deck.position.y = 0.22; deck.castShadow = true; deck.receiveShadow = true;
    const deckTrim = new THREE.Mesh(new THREE.TorusGeometry(5.32, 0.08, 8, 24), gold);
    deckTrim.rotation.x = Math.PI / 2; deckTrim.position.y = 0.44;
    g.add(deck, deckTrim);

    // Striped crimson/cream conical tent roof canvas
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c42d3e' : '#fff5dc';
      ctx.fillRect(i * (512 / 12), 0, 512 / 12 + 1, 128);
    }
    ctx.fillStyle = '#d9a032'; ctx.fillRect(0, 108, 512, 20);
    const rTex = new THREE.CanvasTexture(c); rTex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(rTex);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.8, 3.2, 12),
      new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.62 })
    );
    roof.position.y = 5.45; roof.castShadow = true;
    const spire = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), gold);
    spire.position.y = 7.22;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.4, 12), gold);
    mast.position.y = 2.4;
    g.add(roof, spire, mast);

    // Spinning carousel platform holding 6 colorful bobbing wooden horses!
    const spinner = new THREE.Group();
    const horseCols = [0xf7f2e8, 0xd98f5c, 0x9b6ed1, 0xf5c85b, 0x6ba7c9, 0xe87a9e];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 3.45;
      const pz = Math.sin(a) * 3.45;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.1, 8), gold);
      pole.position.set(px, 2.35, pz);
      const horse = new THREE.Group();
      horse.position.set(px, 1.55, pz);
      horse.rotation.y = -a;
      const hMat = new THREE.MeshStandardMaterial({ color: horseCols[i], roughness: 0.45 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.25), hMat);
      body.castShadow = true;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.36), hMat);
      neck.position.set(0, 0.42, 0.5); neck.rotation.x = 0.25;
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.48), new THREE.MeshStandardMaterial({ color: 0xc42d3e, roughness: 0.55 }));
      saddle.position.y = 0.28;
      horse.add(body, neck, saddle);
      spinner.add(pole, horse);
      this.carouselHorses.push({ horse, phase: i * (Math.PI / 3) });
    }
    g.add(spinner);
    this.carouselSpinner = spinner;
    this.root.add(g);
    this._col(x - 5.2, x + 5.2, z - 5.2, z + 5.2, 0, 5.5, true, 'birthday_carousel');
  }

  _buildFestivalTent(x, z, colA, colB, label) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const wood = this.pbr.woodPlanks('#6e482b', [1, 1]);
    for (const px of [-2.4, 2.4]) {
      for (const pz of [-2.1, 2.1]) {
        this._box(0.14, 3.0, 0.14, wood, px, 1.5, pz, { cast: true, parent: g });
      }
    }
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 === 0 ? colA : colB; ctx.fillRect(i * 32, 0, 32, 64); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(tex);
    const tent = new THREE.Mesh(
      new THREE.ConeGeometry(3.75, 2.2, 4),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 })
    );
    tent.rotation.y = Math.PI / 4; tent.position.y = 4.05; tent.castShadow = true;
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.55), this.pbr.fabric(colA));
    flag.position.set(0.24, 5.25, 0);
    // Serving counter inside tent
    this._box(3.8, 0.92, 1.0, wood, 0, 0.46, 0, { cast: true, parent: g });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.46),
      this.pbr.signTexture(label, { bg: colA, fg: '#fff6e0', border: '#f0cf82', width: 384, height: 72 })
    );
    sign.position.set(0, 2.8, 2.18);
    g.add(tent, flag, sign);
    this.buntingFlags.push(flag);
    this.root.add(g);
    this._col(x - 2.2, x + 2.2, z - 0.8, z + 0.8, 0, 1.3, false);
  }

  _addBuntingLine(x0, z0, x1, z1, y) {
    const colors = [0xe03850, 0xf5be38, 0x28669c, 0x36825b, 0x9b6ed1, 0xf27d4e];
    const wire = new THREE.Mesh(
      new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), 0.03, 0.03),
      this.pbr.darkIron()
    );
    wire.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
    wire.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    this.root.add(wire);
    const n = 22;
    for (let i = 1; i < n; i++) {
      const f = i / n;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.52, 3),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.72 })
      );
      flag.rotation.z = Math.PI;
      flag.position.set(x0 + (x1 - x0) * f, y - 0.28 - Math.sin(f * Math.PI) * 0.55, z0 + (z1 - z0) * f);
      this.root.add(flag);
      this.buntingFlags.push(flag);
    }
  }

  // ---------------------------------------------------------------------------
  // SHARED PROPS & OUTER TOWN PERIMETER
  // ---------------------------------------------------------------------------
  _addSectorSign(x, z, rotY, title, sub, bg, fg) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.1, 8), this.pbr.darkIron());
    pole.position.y = 1.55; pole.castShadow = true;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.72, 0.12),
      this.pbr.woodPlanks('#2a2018', [1, 1])
    );
    board.position.y = 2.8; board.castShadow = true;
    const f1 = new THREE.Mesh(
      new THREE.PlaneGeometry(2.68, 0.62),
      this.pbr.signTexture(title, { bg, fg, sub, border: '#e8c468', width: 512, height: 120 })
    );
    f1.position.set(0, 2.8, 0.07);
    const f2 = f1.clone(); f2.rotation.y = Math.PI; f2.position.z = -0.07;
    g.add(pole, board, f1, f2);
    this.root.add(g);
  }

  _addStreetLamp(x, z) {
    const iron = this.pbr.darkIron();
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.75, 8), iron);
    base.position.y = 0.38;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.4, 8), iron);
    pole.position.y = 2.8; pole.castShadow = true;
    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 6), this.pbr.glass(0xdbe6ec, 0.42));
    globe.position.y = 5.1;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 6), iron);
    cap.position.y = 5.38;
    g.add(base, pole, globe, cap);
    this.root.add(g);
    this._col(x - 0.22, x + 0.22, z - 0.22, z + 0.22, 0, 4.6, false, 'lamp_pole');
  }

  _addWoodenBench(x, z, rotY = 0, addCol = true) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const wood = this.pbr.woodPlanks('#6b462c', [2, 1]);
    const iron = this.pbr.darkIron();
    this._box(2.1, 0.09, 0.54, wood, 0, 0.46, 0, { cast: true, parent: g });
    this._box(2.1, 0.42, 0.08, wood, 0, 0.76, -0.26, { cast: true, parent: g });
    this._box(0.09, 0.46, 0.48, iron, -0.88, 0.23, 0, { parent: g });
    this._box(0.09, 0.46, 0.48, iron, 0.88, 0.23, 0, { parent: g });
    this.root.add(g);
    if (addCol) {
      const c = Math.abs(Math.cos(rotY));
      const s = Math.abs(Math.sin(rotY));
      const hx = (2.1 * c + 0.58 * s) * 0.5;
      const hz = (2.1 * s + 0.58 * c) * 0.5;
      this._col(x - hx, x + hx, z - hz, z + hz, 0, 0.94, false, 'bench');
    }
  }

  _addBlossomTree(x, z, bloomHex = 0xf4a4bf, scale = 1.0) {
    if (!isClearForTree(x, z, 0.3)) return;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.8, 8), this.pbr.woodPlanks('#593b28', [1, 2]));
    trunk.position.y = 1.4; trunk.castShadow = true;
    const leaf = new THREE.MeshStandardMaterial({ color: bloomHex, roughness: 0.82 });
    const puffs = [[0, 3.8, 0, 1.45], [0.95, 3.25, 0.4, 1.05], [-0.9, 3.3, -0.35, 1.08], [0.2, 3.4, -0.85, 0.98], [-0.3, 4.35, 0.25, 1.0]];
    puffs.forEach(([px, py, pz, r]) => {
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leaf);
      p.position.set(px, py, pz); p.scale.y = 0.85; p.castShadow = true;
      g.add(p);
    });
    g.add(trunk);
    this.root.add(g);
    this._col(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 3.6, false);
  }

  _buildOuterPerimeters() {
    // Low stone garden border walls matching visual geometry height (y=1.35)
    // with WIDE OPEN gateways leading freely to all visible parks & all 8 GP crossing gates!
    const wall = this.pbr.dressedStone('#c9bda8', [12, 1]);
    // West wall split cleanly around West Grand Prix Gateway (z: 24.5..35.5)
    this._box(1.0, 1.35, 12.5, wall, -74.5, 0.68, 18.0);
    this._box(1.0, 1.35, 14.5, wall, -74.5, 0.68, 44.5);
    // North-West wall split cleanly around Armory & Balloon Range Gateway (x: -52.0..-41.0)
    this._box(19.5, 1.35, 1.0, wall, -64.0, 0.68, 12.2);
    this._box(6.5, 1.35, 1.0, wall, -37.8, 0.68, 12.2);
    // South wall split around BOTH South GP Gateways (S1 x:-10.5..+2.5 AND S2 x:21.5..33.5!)
    this._box(24.0, 1.35, 1.0, wall, -23.5, 0.68, 79.0);
    this._box(18.5, 1.35, 1.0, wall, 12.0, 0.68, 79.0);
    // North-East wall split cleanly around North Nusantara Overpass Gateway (x: 39.0..51.0)
    this._box(4.5, 1.35, 1.0, wall, 36.8, 0.68, -21.5);
    this._box(23.0, 1.35, 1.0, wall, 63.0, 0.68, -21.5);

    // Physical low-wall colliders match actual rendered stone height (zero invisible sky walls!)
    // East, South-East, and South-West corners remain OPEN so every visible park/bank is reachable.
    this._col(-75.2, -73.8, 12.0, 24.2, 0, 1.45, false, 'outer_west_n');
    this._col(-75.2, -73.8, 37.2, 51.8, 0, 1.45, false, 'outer_west_s');
    this._col(-73.8, -54.0, 11.6, 12.8, 0, 1.45, false, 'outer_nw_w');
    this._col(-41.0, -34.5, 11.6, 12.8, 0, 1.45, false, 'outer_nw_e');
    this._col(-35.5, -11.5, 78.4, 79.6, 0, 1.45, false, 'outer_south_w');
    this._col(2.8, 21.2, 78.4, 79.6, 0, 1.45, false, 'outer_south_mid');
    this._col(34.5, 39.0, -22.2, -20.8, 0, 1.45, false, 'outer_ne_w');
    this._col(51.5, 74.5, -22.2, -20.8, 0, 1.45, false, 'outer_ne_e');
  }

  cycleCarouselSpeed() {
    this.carouselSpeed = this.carouselSpeed === 1.0 ? 2.2 : this.carouselSpeed === 2.2 ? 0.45 : 1.0;
    return this.carouselSpeed;
  }

  update(t) {
    const dt = Math.min(0.05, Math.max(0, t - this._lastT));
    this._lastT = t;
    if (this.windmillSails) {
      this.windmillSails.rotation.z = t * 0.48;
    }
    if (this.weathervane) {
      this.weathervane.rotation.y = Math.sin(t * 0.55) * 0.65 + t * 0.12;
    }
    if (this.toyTrain && this.toyTrainCenter) {
      const a = t * 1.35;
      const { x, z, r } = this.toyTrainCenter;
      this.toyTrain.position.set(x + Math.cos(a) * r, 0.82, z + Math.sin(a) * r);
      this.toyTrain.rotation.y = -a + Math.PI / 2;
    }
    this.canalBoats.forEach(({ g, baseY, phase }) => {
      g.position.y = baseY + Math.sin(t * 1.4 + phase) * 0.06;
      g.rotation.z = Math.sin(t * 1.1 + phase) * 0.025;
    });
    if (this.carouselSpinner) {
      this.carouselAngle += dt * 0.42 * this.carouselSpeed;
      this.carouselSpinner.rotation.y = this.carouselAngle;
    }
    this.carouselHorses.forEach(({ horse, phase }) => {
      horse.position.y = 1.62 + Math.sin(t * 2.4 * this.carouselSpeed + phase) * 0.24;
    });
    this.buntingFlags.forEach((f, idx) => {
      f.rotation.x = Math.sin(t * 2.1 + idx * 0.7) * 0.08;
    });
    this.laundrySheets.forEach((c, idx) => {
      c.rotation.x = Math.sin(t * 1.7 + idx * 1.1) * 0.09;
    });
  }
}
