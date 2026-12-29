/**
 * Per-city declarative layout metadata for Khandwa (Madhya Pradesh — 300 × 300 m town of kunds).
 * Units: metres. y up, +x east, +z south (north is -z). Local origin (0,0).
 * Roads:
 *  - Cross-roads along x = 0 and z = 0, 10 m wide, running from -94 to +94.
 *  - Central roundabout radius 16 m at (0,0) surrounding Ghanta Ghar.
 *  - Historic stepped kund at the end of each road (x/z = ±105).
 */
export const KHANDWA_CITY_META = {
  id: 'khandwa',
  origin: [0, 0],
  roads: {
    eastWest: { z: 0, width: 10, min: -94, max: 94, label: 'Bombay Bazaar Road' },
    northSouth: { x: 0, width: 10, min: -94, max: 94, label: 'Ghanta Ghar Road' },
    roundaboutRadius: 16,
  },
  boatBay: {
    jettyTipX: 137.0,
    jettyTipZ: 120.0,
    minX: 133,
    maxX: 214,
    minZ: 96,
    maxZ: 192,
    islandX: 174,
    islandZ: 148,
    islandRadius: 13.5,
    pierDockX: 159.5,
    pierDockZ: 144.0,
    cupcakes: [
      { x: 144, z: 123 },
      { x: 151, z: 112 },
      { x: 166, z: 116 },
      { x: 184, z: 126 },
      { x: 150, z: 139 },
      { x: 161, z: 162 },
    ],
  },
  landmarkFacts: {
    ghanta_ghar: {
      fact: 'Historic four-faced clock tower rising inside the roundabout—chimes every game hour.',
      width: 10, depth: 10, height: 22, icon: 'heritage',
    },
    suraj_kund: {
      fact: 'Eastern stepped stone tank dedicated to the Sun, glowing warmly at dawn and dusk.',
      width: 22, depth: 22, height: 0, icon: 'park',
    },
    padam_kund: {
      fact: 'Western stepped tank carpeted in blooming pink and white lotus petals.',
      width: 22, depth: 22, height: 0, icon: 'park',
    },
    bhima_kund: {
      fact: 'Deep southern stepped tank hewn from massive weathered basalt blocks.',
      width: 22, depth: 22, height: 0, icon: 'park',
    },
    rameshwar_kund: {
      fact: 'Northern sacred stepped tank with a peaceful Shiva shrine and flickering diyas.',
      width: 22, depth: 22, height: 0, icon: 'worship', isWorship: true,
    },
    dadaji_darbar: {
      fact: 'Revered pilgrimage courtyard with two samadhis and an eternal glowing dhuni fire.',
      width: 56, depth: 46, height: 18, icon: 'worship', isWorship: true,
    },
    tulja_bhavani: {
      fact: 'Saffron-and-red goddess temple surrounded by brass bells and Navratri fair stalls.',
      width: 24, depth: 24, height: 14, icon: 'worship', isWorship: true,
    },
    gauri_kunj: {
      fact: 'Kishore Kumar memorial and auditorium with a stage, microphone statue, and note garden.',
      width: 34, depth: 26, height: 10, icon: 'heritage',
    },
    ganguly_house: {
      fact: 'Weathered ancestral home of Ashok and Kishore Kumar with classic wooden shutters.',
      width: 22, depth: 18, height: 8, icon: 'home',
    },
    bombay_bazaar_south: {
      fact: 'Old sweet-shop row with carved wooden balconies—home to Lala Ji Jalebi Bhandar.',
      width: 60, depth: 12, height: 7, icon: 'food',
    },
    bombay_bazaar_north: {
      fact: 'Bustling bazaar lane of handloom cloth merchants and gleaming brassware shops.',
      width: 60, depth: 12, height: 7, icon: 'food',
    },
    collectorate: {
      fact: 'Colonial yellow-stone office framed by arched verandahs and a red-tiled roof.',
      width: 44, depth: 24, height: 12, icon: 'heritage',
    },
    khandwa_junction: {
      fact: 'Busy old railway junction—catch the northbound BDAY EXP toward Jalandhar.',
      width: 60, depth: 22, height: 9, icon: 'heritage',
    },
    vitthal_mandir: {
      fact: 'Serene carved dark teak and sheesham wooden temple south-west of the clock tower.',
      width: 16, depth: 16, height: 11, icon: 'worship', isWorship: true,
    },
    nagchun_dam: {
      fact: 'Breezy stone dam wall, reservoir lake, and green picnic lawn north-east of town.',
      width: 70, depth: 36, height: 2, icon: 'park',
    },
    hanuwantiya_jetty: {
      fact: 'Wooden lakeside pier—board a boat to collect cupcakes and reach the island pavilion!',
      width: 26, depth: 20, height: 3, icon: 'park',
    },
  },
  waterZones: [
    // Four stepped kund basins (inset inside the 22×22 stone rims)
    { id: 'suraj_kund_water', shape: 'box', x: 105, z: 0, hw: 7.8, hd: 7.8, label: 'Suraj Kund' },
    { id: 'padam_kund_water', shape: 'box', x: -105, z: 0, hw: 7.8, hd: 7.8, label: 'Padam Kund' },
    { id: 'bhima_kund_water', shape: 'box', x: 0, z: 105, hw: 7.8, hd: 7.8, label: 'Bhima Kund' },
    { id: 'rameshwar_kund_water', shape: 'box', x: 0, z: -105, hw: 7.8, hd: 7.8, label: 'Rameshwar Kund' },
    // Nagchun Dam reservoir behind the stone wall
    { id: 'nagchun_water', shape: 'box', x: 60, z: -132, hw: 33.5, hd: 10.5, label: 'Nagchun Dam Lake' },
    // Hanuwantiya Bay shore barriers (leaving wooden jetty deck x∈[112, 138], z∈[115, 125] walkable!)
    { id: 'hanuwantiya_bay_east', shape: 'box', x: 179, z: 144, hw: 40, hd: 49, label: 'Hanuwantiya Reservoir' },
    { id: 'hanuwantiya_bay_north', shape: 'box', x: 133, z: 105.5, hw: 10, hd: 9.0, label: 'Hanuwantiya Reservoir' },
    { id: 'hanuwantiya_bay_south', shape: 'box', x: 133, z: 158, hw: 10, hd: 32, label: 'Hanuwantiya Reservoir' },
  ],
  worshipZones: [
    { id: 'khandwa_dadaji_calm', name: 'Dadaji Dhuniwale Darbar', x: -75, z: 75, r: 28.0 },
    { id: 'khandwa_tulja_calm', name: 'Tulja Bhavani Precinct', x: -75, z: 125, r: 16.0 },
    { id: 'khandwa_vitthal_calm', name: 'Vitthal Mandir Precinct', x: -35, z: 35, r: 12.0 },
    { id: 'khandwa_rameshwar_calm', name: 'Rameshwar Kund Shrine', x: 0, z: -105, r: 15.0 },
  ],
  walkingLines: [
    { name: 'Anil', role: 'Clock Keeper', line: '“Pause near Ghanta Ghar on the hour to hear the old brass bell chime across town.”' },
    { name: 'Rekha', role: 'Sweet Lover', line: '“Lala Ji’s hot desi-ghee jalebis in Bombay Bazaar South are worth the walk!”' },
    { name: 'Rohan', role: 'Musician', line: '“Gauri Kunj and Ganguly House still echo with Kishore Kumar’s evergreen tunes.”' },
    { name: 'Bhavna', role: 'Devotee', line: '“All four temples and Rameshwar Kund welcome quiet footsteps and calm bells.”' },
    { name: 'Manoj', role: 'Rail Clerk', line: '“Board the northbound express at Khandwa Junction when you are ready for Jalandhar!”' },
    { name: 'Kiran', role: 'Boat Guide', line: '“Walk right out onto Hanuwantiya Jetty to steer a boat to the island!”' },
  ],
  // Warm yellow & brick Khandwa residences kept well clear of roads, roundabout & all 16 landmarks
  outerHouses: [
    // NW residential pockets (south of Khandwa Junction & west of Rameshwar Kund)
    { x: -124, z: -42, rotY: Math.PI / 2, w: 9.0, h: 6.4, d: 7.2, color: 0xe6c88a },
    { x: -124, z: -62, rotY: Math.PI / 2, w: 8.6, h: 6.2, d: 7.0, color: 0xd79f78 },
    { x: -126, z: -96, rotY: 0, w: 9.4, h: 6.6, d: 7.2, color: 0xe8d0a2 },
    { x: -84, z: -106, rotY: 0, w: 9.2, h: 6.4, d: 7.2, color: 0xd5966c },
    { x: -46, z: -106, rotY: 0, w: 9.0, h: 6.8, d: 7.0, color: 0xebd39c },
    { x: -24, z: -30, rotY: Math.PI / 2, w: 8.6, h: 6.6, d: 6.8, color: 0xe3c388 },
    { x: -24, z: -84, rotY: Math.PI / 2, w: 8.8, h: 6.4, d: 7.0, color: 0xd2916c },
    // NE residential pockets near Gauri Kunj & Ganguly House
    { x: 26, z: -78, rotY: 0, w: 9.0, h: 6.6, d: 7.2, color: 0xe7c98f },
    { x: 64, z: -78, rotY: 0, w: 9.4, h: 6.2, d: 7.4, color: 0xdca77a },
    { x: 102, z: -78, rotY: 0, w: 8.8, h: 6.4, d: 7.0, color: 0xebd5a6 },
    { x: 128, z: -48, rotY: -Math.PI / 2, w: 9.0, h: 6.4, d: 7.0, color: 0xd3946c },
    { x: 126, z: -112, rotY: -Math.PI / 2, w: 9.2, h: 6.4, d: 7.2, color: 0xe6cb94 },
    // SW pockets near Padam Kund, Vitthal Mandir & Tulja Bhavani
    { x: -128, z: 38, rotY: Math.PI / 2, w: 9.0, h: 6.2, d: 7.0, color: 0xe7c88a },
    { x: -128, z: 74, rotY: Math.PI / 2, w: 8.8, h: 6.6, d: 7.0, color: 0xd39069 },
    { x: -126, z: 112, rotY: Math.PI / 2, w: 9.0, h: 6.4, d: 7.2, color: 0xe8d0a2 },
    { x: -28, z: 68, rotY: -Math.PI / 2, w: 8.8, h: 6.4, d: 7.0, color: 0xdeb082 },
    { x: -28, z: 92, rotY: -Math.PI / 2, w: 8.6, h: 6.2, d: 6.8, color: 0xe7ca8f },
    { x: -30, z: 128, rotY: Math.PI, w: 9.4, h: 6.6, d: 7.2, color: 0xd4966e },
    // SE pockets near Collectorate & Bhima Kund
    { x: 32, z: 108, rotY: Math.PI, w: 9.2, h: 6.4, d: 7.2, color: 0xe8cfa0 },
    { x: 64, z: 108, rotY: Math.PI, w: 9.0, h: 6.8, d: 7.2, color: 0xd79972 },
    { x: 96, z: 108, rotY: Math.PI, w: 8.8, h: 6.4, d: 7.0, color: 0xebd39a },
    { x: 118, z: 42, rotY: -Math.PI / 2, w: 9.0, h: 6.6, d: 7.2, color: 0xdba678 },
    { x: 118, z: 68, rotY: -Math.PI / 2, w: 9.0, h: 6.4, d: 7.0, color: 0xe6c78c },
    { x: 56, z: 134, rotY: Math.PI, w: 9.4, h: 6.2, d: 7.2, color: 0xd4936c },
    // Outer north/south/west framing blocks
    { x: -12, z: -134, rotY: 0, w: 8.8, h: 6.0, d: 7.0, color: 0xe7cc96 },
    { x: -58, z: -132, rotY: 0, w: 9.4, h: 6.4, d: 7.2, color: 0xd79a72 },
    { x: 16, z: 134, rotY: Math.PI, w: 9.0, h: 6.2, d: 7.0, color: 0xe5c78c },
  ],
  trees: [
    // Ghanta Ghar roundabout avenues (well clear of 10 m roads & r=16 roundabout)
    { x: -24, z: -12, species: 'neem', scale: 1.05 },
    { x: -46, z: -12, species: 'peepal', scale: 1.12 },
    { x: -72, z: -12, species: 'mango', scale: 1.08 },
    { x: -24, z: 12, species: 'neem', scale: 1.05 },
    { x: -52, z: 12, species: 'peepal', scale: 1.1 },
    { x: -82, z: 12, species: 'mango', scale: 1.08 },
    { x: -12, z: -26, species: 'neem', scale: 1.05 },
    { x: -12, z: -56, species: 'mango', scale: 1.05 },
    { x: -12, z: -84, species: 'peepal', scale: 1.12 },
    { x: 12, z: -32, species: 'neem', scale: 1.02 },
    { x: 12, z: -60, species: 'mango', scale: 1.06 },
    { x: 12, z: -84, species: 'peepal', scale: 1.1 },
    { x: 12, z: 36, species: 'neem', scale: 1.05 },
    { x: 12, z: 62, species: 'mango', scale: 1.08 },
    { x: 12, z: 84, species: 'peepal', scale: 1.12 },
    { x: -12, z: 36, species: 'neem', scale: 1.05 },
    { x: -12, z: 62, species: 'mango', scale: 1.08 },
    { x: -12, z: 84, species: 'peepal', scale: 1.12 },
    // Around the four stepped kunds
    { x: 124, z: -14, species: 'peepal', scale: 1.2 },
    { x: 124, z: 14, species: 'mango', scale: 1.15 },
    { x: -124, z: -14, species: 'peepal', scale: 1.2 },
    { x: -124, z: 14, species: 'mango', scale: 1.15 },
    { x: -18, z: 122, species: 'neem', scale: 1.16 },
    { x: 18, z: 122, species: 'peepal', scale: 1.18 },
    { x: -18, z: -122, species: 'peepal', scale: 1.18 },
    { x: 18, z: -122, species: 'mango', scale: 1.12 },
    // Nagchun Dam picnic lawn & Gauri Kunj / Ganguly House gardens
    { x: 30, z: -98, species: 'mango', scale: 1.15 },
    { x: 52, z: -98, species: 'neem', scale: 1.12 },
    { x: 74, z: -98, species: 'peepal', scale: 1.16 },
    { x: 96, z: -98, species: 'mango', scale: 1.14 },
    { x: 82, z: -45, species: 'peepal', scale: 1.12 },
    // Darbar, Collectorate & Hanuwantiya shoreline shade trees
    { x: -42, z: 112, species: 'peepal', scale: 1.2 },
    { x: -102, z: 128, species: 'mango', scale: 1.16 },
    { x: 28, z: 54, species: 'neem', scale: 1.12 },
    { x: 96, z: 54, species: 'mango', scale: 1.14 },
    { x: 102, z: 126, species: 'neem', scale: 1.14 },
  ],
};
