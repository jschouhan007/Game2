/**
 * Per-city declarative layout metadata for Betma (Madhya Pradesh — 240 × 240 m Malwa town).
 * Units: metres. y up, +x east, +z south (north is -z). Local origin (0,0).
 * Positions use centre (x, z), width along x, depth along z.
 * Roads:
 *  - Indore–Ahmedabad Road: east-west along z = 0, 12 m wide (z ∈ [-6, +6]).
 *  - Bazaar Street: north-south along x = 0, 8 m wide (x ∈ [-4, +4]).
 */
export const BETMA_CITY_META = {
  id: 'betma',
  origin: [0, 0],
  roads: {
    eastWest: { z: 0, width: 12, label: 'Indore–Ahmedabad Road' },
    northSouth: { x: 0, width: 8, label: 'Bazaar Street' },
  },
  landmarkFacts: {
    gurudwara_betma: {
      fact: 'Guru Nanak is believed to have visited this peaceful marble Gurudwara and Sarovar.',
      width: 44, depth: 36, height: 16, icon: 'worship', isWorship: true,
    },
    langar_hall: {
      fact: 'Open community kitchen where volunteers serve warm meals on floor mats.',
      width: 30, depth: 18, height: 7, icon: 'worship', isWorship: true,
    },
    town_talab: {
      fact: 'Historic Malwa pond with stepped stone ghats, lotus blooms, and drifting ducks.',
      width: 50, depth: 40, height: 0, icon: 'park',
    },
    betma_mandir: {
      fact: 'White shikhara shrine beside the talab, shaded by an old peepal tree.',
      width: 14, depth: 14, height: 12, icon: 'worship', isWorship: true,
    },
    bus_stand: {
      fact: 'Roadside bus bay connecting Betma along the Indore–Ahmedabad highway.',
      width: 15, depth: 12, height: 5, icon: 'heritage',
    },
    bhoj_pavilion: {
      fact: 'King Bhoj’s copper-plate inscription of 1020 CE was discovered in Betma.',
      width: 8, depth: 8, height: 4, icon: 'heritage',
    },
    bazaar_west: {
      fact: 'West row of kirana, cloth, sweet, and cycle repair shops facing Bazaar Street.',
      width: 10, depth: 70, height: 6, icon: 'food',
    },
    bazaar_east: {
      fact: 'East row with Raju’s tea stall, tailor, mobile shop, and hot jalebi counter.',
      width: 10, depth: 70, height: 6, icon: 'food',
    },
    weekly_haat: {
      fact: 'Weekly village market buzzing with cloth stalls, vegetables, and glass bangles.',
      width: 44, depth: 34, height: 3, icon: 'food',
    },
    jain_mandir: {
      fact: 'White marble-finished temple with carved pillars and a slender flag-topped spire.',
      width: 18, depth: 18, height: 12, icon: 'worship', isWorship: true,
    },
    town_school: {
      fact: 'L-shaped cream and terracotta school block with a sunny morning playground.',
      width: 40, depth: 26, height: 8, icon: 'home',
    },
    family_plot: {
      fact: 'Empty decorated plot set aside for a future family home in Betma.',
      width: 20, depth: 20, height: 7, icon: 'home',
    },
  },
  waterZones: [
    // Town Talab (65, -65), 50 × 40 m
    { id: 'betma_talab', shape: 'box', x: 65, z: -65, hw: 23.6, hd: 18.6, label: 'Town Talab' },
    // Gurudwara Betma Sahib reflective courtyard Sarovar (centred at -60, -43)
    { id: 'betma_sarovar', shape: 'box', x: -60, z: -43, hw: 5.1, hd: 5.1, label: 'Sarovar' },
  ],
  worshipZones: [
    { id: 'betma_gurudwara_calm', name: 'Gurudwara Betma Sahib Precinct', x: -60, z: -55, r: 23.0 },
    { id: 'betma_langar_calm', name: 'Langar Hall Precinct', x: -60, z: -95, r: 16.5 },
    { id: 'betma_shiv_calm', name: 'Talab Shiv Temple Precinct', x: 65, z: -30, r: 12.0 },
    { id: 'betma_jain_calm', name: 'Jain Mandir Precinct', x: -45, z: 35, r: 13.0 },
  ],
  walkingLines: [
    { name: 'Meera Bai', role: 'Flower Seller', line: '“Fresh marigolds straight from the Haat Ground this morning!”' },
    { name: 'Harish Kaka', role: 'Retired Postman', line: '“King Bhoj’s 1020 CE copper plate was found right here in Betma!”' },
    { name: 'Kavita', role: 'School Teacher', line: '“Morning assembly at Betma Vidyalaya starts right under the flagpole.”' },
    { name: 'Mohan', role: 'Farmer', line: '“Wheat and soyabean fields surround every edge of our quiet town.”' },
    { name: 'Sunita Didi', role: 'Sweet Maker', line: '“Hot jalebis come straight out of the kadhai on Bazaar East Row!”' },
    { name: 'Devendra', role: 'Bus Regular', line: '“Catch the Indore highway bus from the tin-shed stand across the road.”' },
  ],
  // Cream & terracotta 1–2 floor Malwa houses kept strictly clear of roads & all 12 landmarks
  outerHouses: [
    // North-west & west outer edge
    { x: -96, z: -24, rotY: 0, w: 8.0, h: 3.6, d: 6.2, color: 0xebd9c0 },
    { x: -102, z: -48, rotY: Math.PI / 2, w: 7.4, h: 6.4, d: 5.8, color: 0xdfb99b },
    { x: -98, z: 22, rotY: Math.PI, w: 7.8, h: 3.8, d: 6.0, color: 0xe8cfb6 },
    { x: -98, z: 42, rotY: Math.PI / 2, w: 7.0, h: 6.2, d: 5.8, color: 0xe5d3bc },
    { x: -84, z: 18, rotY: 0, w: 7.4, h: 3.6, d: 5.8, color: 0xdcb493 },
    { x: -64, z: 16, rotY: 0, w: 7.2, h: 6.2, d: 5.6, color: 0xf0dfca },
    // North edge
    { x: -24, z: -56, rotY: Math.PI / 2, w: 7.6, h: 6.2, d: 6.0, color: 0xe9d4ba },
    { x: -22, z: -76, rotY: Math.PI / 2, w: 8.2, h: 3.8, d: 6.2, color: 0xd9b394 },
    { x: 16, z: -56, rotY: -Math.PI / 2, w: 7.4, h: 6.4, d: 5.8, color: 0xe8d9c5 },
    { x: 18, z: -76, rotY: -Math.PI / 2, w: 8.0, h: 3.6, d: 6.0, color: 0xe3bfa1 },
    { x: 18, z: -96, rotY: 0, w: 7.6, h: 6.2, d: 5.8, color: 0xe8cfb6 },
    { x: -18, z: -96, rotY: 0, w: 7.2, h: 3.6, d: 5.8, color: 0xecdac3 },
    // East edge
    { x: 96, z: -22, rotY: -Math.PI / 2, w: 7.6, h: 6.2, d: 6.0, color: 0xe9d4ba },
    { x: 102, z: 22, rotY: -Math.PI / 2, w: 7.8, h: 3.8, d: 6.0, color: 0xdcb493 },
    { x: 98, z: 42, rotY: -Math.PI / 2, w: 7.4, h: 6.2, d: 5.8, color: 0xe8d5be },
    { x: 98, z: 62, rotY: -Math.PI / 2, w: 7.2, h: 3.8, d: 5.6, color: 0xdfb99b },
    // South & south-east lanes
    { x: -34, z: 64, rotY: Math.PI / 2, w: 7.2, h: 3.6, d: 5.8, color: 0xe8d3ba },
    { x: -34, z: 86, rotY: Math.PI, w: 7.6, h: 6.2, d: 6.0, color: 0xdcb493 },
    { x: 36, z: 78, rotY: 0, w: 7.6, h: 6.2, d: 6.0, color: 0xecd9c0 },
    { x: 54, z: 80, rotY: 0, w: 7.2, h: 3.8, d: 5.8, color: 0xe0ba9a },
    { x: 70, z: 82, rotY: 0, w: 7.4, h: 6.0, d: 5.6, color: 0xe8d5be },
    { x: -16, z: 102, rotY: Math.PI, w: 7.8, h: 3.8, d: 5.8, color: 0xe9d4ba },
    { x: 16, z: 102, rotY: Math.PI, w: 7.6, h: 6.2, d: 5.8, color: 0xdcb493 },
  ],
  trees: [
    // Around Gurudwara & Langar
    { x: -86, z: -60, species: 'peepal', scale: 1.25 },
    { x: -86, z: -84, species: 'neem', scale: 1.15 },
    { x: -34, z: -68, species: 'mango', scale: 1.1 },
    { x: -34, z: -90, species: 'neem', scale: 1.05 },
    // Talab & Shiv Temple banks
    { x: 40, z: -88, species: 'mango', scale: 1.15 },
    { x: 64, z: -92, species: 'neem', scale: 1.15 },
    { x: 92, z: -76, species: 'peepal', scale: 1.2 },
    { x: 94, z: -50, species: 'mango', scale: 1.1 },
    { x: 50, z: -32, species: 'neem', scale: 1.0 },
    // Along Indore–Ahmedabad Road verges (well outside z ∈ [-6, +6])
    { x: -50, z: -11, species: 'neem', scale: 1.05 },
    { x: -16, z: -11, species: 'neem', scale: 1.0 },
    { x: 18, z: -11, species: 'mango', scale: 0.95 },
    { x: 54, z: -11, species: 'neem', scale: 1.05 },
    { x: 82, z: -11, species: 'peepal', scale: 1.1 },
    { x: -82, z: 11, species: 'mango', scale: 1.05 },
    { x: -54, z: 11, species: 'neem', scale: 1.0 },
    { x: -24, z: 11, species: 'neem', scale: 0.95 },
    { x: 24, z: 11, species: 'neem', scale: 0.95 },
    { x: 54, z: 11, species: 'mango', scale: 1.0 },
    { x: 82, z: 11, species: 'neem', scale: 1.05 },
    // Jain Mandir & School shade
    { x: -64, z: 36, species: 'peepal', scale: 1.15 },
    { x: -30, z: 48, species: 'neem', scale: 0.98 },
    { x: -94, z: 72, species: 'mango', scale: 1.15 },
    { x: -46, z: 86, species: 'neem', scale: 1.05 },
    // Weekly Haat & Family House Plot
    { x: 30, z: 66, species: 'mango', scale: 1.05 },
    { x: 84, z: 46, species: 'neem', scale: 1.1 },
    { x: 102, z: 92, species: 'mango', scale: 1.1 },
    { x: 76, z: 98, species: 'neem', scale: 1.0 },
  ],
};
