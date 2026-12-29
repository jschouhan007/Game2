/**
 * Starter Test City ("Test Town") added alongside the existing five cities
 * to showcase the shared procedural building kit on an open, calm township grid.
 * Units: metres. y up, +x east, +z south (north is -z). Local origin (0,0).
 * Roads (width 7m along X and Z axes through 0,0) stay strictly clear.
 */
export const TEST_TOWN_CONFIG = {
  id: 'test_town',
  act: 6,
  isSandbox: true,
  name: 'Test Town',
  region: 'Foundation Preview',
  timeLabel: 'Clear Day',
  mood: 'bright_afternoon',
  layoutStyle: 'open_kit_grid',
  townRadius: 38,
  bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 },
  groundY: 0,
  hasHazards: false,
  spawn: { x: 0, z: 14 },
  stationPos: null,
  geo: { lat: 24.5, lon: 75.8 },
  objective: 'Explore the shared procedural building kit: 1–3 floor houses, sample shop, calm shrine corner, glowing lamps, Day/Night toggle & walking NPCs.',
  nextCityId: null,
  origin: [0, 0],
  landmarks: [
    { type: 'kit_house_a', x: -13, z: -12, rotY: 0, name: 'Neem Courtyard House', fact: '2-floor lime-plaster house with balcony, water tank & swaying clothesline.' },
    { type: 'kit_house_b', x: 13, z: -13, rotY: -Math.PI * 0.5, name: 'Ochre Terrace Home', fact: '3-floor township home showcasing glowing night windows & parapet roof.' },
    { type: 'kit_house_c', x: -14, z: 12, rotY: Math.PI * 0.5, name: 'Blue Door Cottage', fact: '1-floor cozy starter home beside a shady neem tree.' },
    { type: 'kit_house_d', x: 14, z: 13, rotY: Math.PI, name: 'Terracotta Corner House', fact: '2-floor sandstone house with projecting balcony & rooftop tank.' },
    { type: 'kit_shop_sample', x: -13, z: 24, rotY: Math.PI, name: 'Malwa General Store', fact: 'Sample corner shop with rolling shutter, striped awning & original signboard.' },
    { type: 'heritage_chhatri', x: 0, z: -20, rotY: 0, name: 'Township Chhatri Pavilion', fact: 'Shared domed pavilion resting on carved pillars—a calm quiet corner.' },
  ],
  landmarkFacts: {
    kit_house_a: { fact: '2-floor lime-plaster house with balcony, water tank & swaying clothesline.', width: 8, depth: 7, icon: 'home' },
    kit_house_b: { fact: '3-floor township home showcasing glowing night windows & parapet roof.', width: 8, depth: 7, icon: 'home' },
    kit_house_c: { fact: '1-floor cozy starter home beside a shady neem tree.', width: 7, depth: 6, icon: 'home' },
    kit_house_d: { fact: '2-floor sandstone house with projecting balcony & rooftop tank.', width: 8, depth: 7, icon: 'home' },
    kit_shop_sample: { fact: 'Sample corner shop with rolling shutter, striped awning & original signboard.', width: 7, depth: 6, icon: 'food' },
    heritage_chhatri: { fact: 'Shared domed pavilion resting on carved pillars—a calm quiet corner.', width: 6, depth: 6, icon: 'worship', isWorship: true },
  },
  houses: [
    { x: -13, z: -12, rotY: 0, width: 7.2, depth: 6.0, floors: 2, wallColor: 0xebd8bf, doorColor: 0x2c6e7a, balcony: true, clothesLine: true, waterTank: true, seed: 1 },
    { x: 13, z: -13, rotY: -Math.PI * 0.5, width: 7.6, depth: 6.2, floors: 3, wallColor: 0xe3c295, doorColor: 0x8d2b2b, balcony: true, clothesLine: true, waterTank: true, seed: 2 },
    { x: -14, z: 12, rotY: Math.PI * 0.5, width: 6.4, depth: 5.6, floors: 1, wallColor: 0xcbdbe4, doorColor: 0x255a8a, balcony: false, clothesLine: true, waterTank: true, seed: 3 },
    { x: 14, z: 13, rotY: Math.PI, width: 7.4, depth: 6.0, floors: 2, wallColor: 0xdfb199, doorColor: 0x3b6e4c, balcony: true, clothesLine: true, waterTank: true, seed: 4 },
  ],
  shops: [
    { x: -13, z: 24, rotY: Math.PI, name: 'Malwa General', sub: 'Daily Provisions & Chai', awningColor: '#9f2a2b', signBg: '#23313d', shutterOpen: 0.72 },
  ],
  waterZones: [],
  worshipZones: [
    { id: 'test_chhatri_calm', name: 'Chhatri Quiet Corner', x: 0, z: -20, r: 8.5 },
  ],
  walkingLines: [
    { name: 'Asha', role: 'Township Resident', line: '“Welcome to Test Town! Try toggling Dawn, Dusk, or Night to see our windows glow.”' },
    { name: 'Vikram', role: 'Local Builder', line: '“Every house here comes from our shared procedural kit—zero external models!”' },
    { name: 'Priti', role: 'Morning Walker', line: '“The Chhatri pavilion to the north is our calm quiet corner.”' },
  ],
  walkingPaths: [
    { from: { x: -24, z: -2.2 }, to: { x: 24, z: -2.2 }, speed: 2.2 },
    { from: { x: 2.2, z: 22 }, to: { x: 2.2, z: -12 }, speed: 2.0 },
    { from: { x: 22, z: 2.2 }, to: { x: -22, z: 2.2 }, speed: 1.9 },
  ],
  trees: [
    { x: -22, z: -12, species: 'neem', scale: 1.08 },
    { x: 22, z: -13, species: 'peepal', scale: 1.05 },
    { x: -22, z: 12, species: 'mango', scale: 1.02 },
    { x: 22, z: 12, species: 'neem', scale: 1.0 },
    { x: -8, z: -24, species: 'peepal', scale: 1.12 },
    { x: 8, z: -24, species: 'mango', scale: 1.0 },
    { x: 24, z: 24, species: 'neem', scale: 0.96 },
    { x: -24, z: 24, species: 'mango', scale: 0.95 },
  ],
  lamps: [
    { x: -4.4, z: -6 }, { x: 4.4, z: -6 },
    { x: -4.4, z: 6 }, { x: 4.4, z: 6 },
    { x: -16, z: -4.4 }, { x: 16, z: -4.4 },
    { x: -16, z: 4.4 }, { x: 16, z: 4.4 },
  ],
  npcs: [],
  hazards: [],
  chests: [],
  cupcakePts: [],
  stickyNotes: [],
  trainLine: 'Preview Sandbox',
};
