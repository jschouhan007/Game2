/**
 * Per-city declarative layout metadata for Jalandhar (Punjab — 400 × 400 m lively Punjabi city).
 * Units: metres. y up, +x east, +z south (north is -z). Local origin (0,0).
 * Roads:
 *  - GT Road: east-west along z = 0, 14 m wide (z ∈ [-7, +7]). East end leads to Eastwood Village.
 *  - Cross Road: north-south along x = 0, 10 m wide (x ∈ [-5, +5]).
 */
export const JALANDHAR_CITY_META = {
  id: 'jalandhar',
  origin: [0, 0],
  roads: {
    eastWest: { z: 0, width: 14, label: 'GT Road → Eastwood Village' },
    northSouth: { x: 0, width: 10, label: 'Cross Road' },
    eastwoodGatePos: { x: 188, z: 0 },
  },
  landmarkFacts: {
    devi_talab_tank: {
      fact: 'Expansive 70 m sacred tank ringed by wide marble walkways around a seated Shiva fountain.',
      width: 70, depth: 70, height: 0, icon: 'park',
    },
    devi_talab: {
      fact: 'Golden-domed temple glowing with festival lights beside a serene cave-shrine path.',
      width: 34, depth: 30, height: 24, icon: 'worship', isWorship: true,
    },
    imam_nasir: {
      fact: 'White mausoleum framed by four tall corner spires and an arched courtyard.',
      width: 34, depth: 30, height: 18, icon: 'heritage',
    },
    old_shiv_mandir: {
      fact: 'Historic Shiva temple entered through a mosque-style arched gate—a shared heritage blend.',
      width: 18, depth: 18, height: 13, icon: 'heritage',
    },
    gur_mandi: {
      fact: 'Lively old market lane piled high with golden jaggery sacks and fragrant spice baskets.',
      width: 70, depth: 14, height: 7, icon: 'food',
    },
    sodal_mandir: {
      fact: 'Colourful shrine with its own sacred tank and fluttering annual fair banners.',
      width: 24, depth: 24, height: 12, icon: 'heritage',
    },
    talhan_gurudwara: {
      fact: 'Serene white gurudwara where visitors offer colourful toy aeroplanes on gleaming shelves.',
      width: 28, depth: 26, height: 14, icon: 'worship', isWorship: true,
    },
    model_town: {
      fact: 'Fairy-lit modern avenue of cafés, boutiques, and Haveli Host’s tall kulhad lassi stall.',
      width: 60, depth: 14, height: 8, icon: 'food',
    },
    sports_market: {
      fact: 'World-famous Jalandhar sports hub displaying handcrafted cricket bats, balls, and hockey sticks.',
      width: 60, depth: 14, height: 7, icon: 'heritage',
    },
    st_marys: {
      fact: 'Graceful cathedral crowned with a golden cross, pointed windows, and a quiet lawn.',
      width: 22, depth: 34, height: 20, icon: 'worship', isWorship: true,
    },
    nikku_park: {
      fact: 'Favourite family park—step inside to ride the merry-go-round and watch the musical fountain!',
      width: 50, depth: 40, height: 6, icon: 'park',
    },
    jalandhar_junction: {
      fact: 'Jalandhar City railway station—arrive from Khandwa or board BDAY EXP to Eastwood Village.',
      width: 60, depth: 22, height: 9, icon: 'heritage',
    },
    wonderland: {
      fact: 'Thrilling park featuring a moving roller coaster, wave pool, haunted house, and rain-dance floor.',
      width: 80, depth: 60, height: 20, icon: 'park',
    },
    jang_azadi: {
      fact: 'Petal-domed memorial & 45 m martyrs’ minar. Real life location: Kartarpur.',
      width: 60, depth: 60, height: 45, icon: 'heritage',
    },
    science_city: {
      fact: 'Silver space-theatre dome & dinosaur park. Real life location: Kapurthala Road.',
      width: 80, depth: 60, height: 18, icon: 'park',
    },
    desh_bhagat: {
      fact: 'Proud heritage memorial hall fronted by a grand sweeping staircase.',
      width: 36, depth: 24, height: 11, icon: 'heritage',
    },
  },
  waterZones: [
    // Devi Talab Tank basin inset so broad marble walkway around the 70×70 perimeter stays walkable
    { id: 'jal_devi_talab_water', shape: 'box', x: -70, z: -80, hw: 26.5, hd: 26.5, label: 'Devi Talab Tank' },
    // Sodal Mandir small tank
    { id: 'jal_sodal_tank', shape: 'box', x: -140, z: -72, hw: 6.2, hd: 3.8, label: 'Sodal Tank' },
    // Wonderland Park wave pool (inside SW quadrant of Wonderland)
    { id: 'jal_wonderland_wave', shape: 'box', x: -102, z: 147, hw: 13.5, hd: 8.5, label: 'Wonderland Wave Pool' },
  ],
  // Strictly ONLY Devi Talab Mandir, Talhan Gurudwara, and St. Mary's Cathedral
  worshipZones: [
    { id: 'jal_devi_calm', name: 'Devi Talab Mandir Precinct', x: -70, z: -135, r: 22.0 },
    { id: 'jal_talhan_calm', name: 'Talhan Gurudwara Precinct', x: 70, z: -50, r: 19.0 },
    { id: 'jal_marys_calm', name: 'St. Mary’s Cathedral Precinct', x: 45, z: 50, r: 20.0 },
  ],
  walkingLines: [
    { name: 'Harpreet', role: 'Sports Maker', line: '“Hand-seasoned Kashmir willow bats and hockey sticks ship worldwide from right here!”' },
    { name: 'Simran', role: 'Lassi Fan', line: '“Grab a tall kulhad mango lassi from Haveli Host over at Model Town Market!”' },
    { name: 'Gurpreet Ji', role: 'Elder', line: '“At Talhan Gurudwara, devotees lovingly offer tiny toy aeroplanes on the shelves.”' },
    { name: 'Aman', role: 'Coaster Fan', line: '“Wonderland Park’s rain-dance floor and roller coaster glow brighter at twilight!”' },
    { name: 'Kiran', role: 'Painter', line: '“St. Mary’s garden and Devi Talab Mandir are wonderfully peaceful at dusk.”' },
    { name: 'Rajveer', role: 'Tractor Driver', line: '“Head straight east down GT Road—Eastwood Village is right through the glowing gate!”' },
  ],
  // Colourful Punjabi outer residences kept strictly clear of GT Road, Cross Road & all 16 landmarks
  outerHouses: [
    // NW residential lanes
    { x: -182, z: -80, rotY: Math.PI / 2, w: 9.6, h: 6.8, d: 7.4, color: 0xf0cfa0 },
    { x: -182, z: -40, rotY: Math.PI / 2, w: 9.2, h: 6.6, d: 7.2, color: 0xe6a88a },
    { x: -140, z: -26, rotY: 0, w: 9.4, h: 6.8, d: 7.2, color: 0xd7e3d4 },
    { x: -102, z: -26, rotY: 0, w: 9.0, h: 6.6, d: 7.0, color: 0xf2dfb5 },
    { x: -20, z: -26, rotY: Math.PI / 2, w: 9.2, h: 7.0, d: 7.2, color: 0xe7b49b },
    { x: -20, z: -60, rotY: Math.PI / 2, w: 9.0, h: 6.6, d: 7.2, color: 0xece0c8 },
    { x: -20, z: -106, rotY: Math.PI / 2, w: 9.4, h: 6.8, d: 7.4, color: 0xd8d3e6 },
    { x: -70, z: -176, rotY: 0, w: 10.2, h: 6.8, d: 7.8, color: 0xf2d2a2 },
    // NE residential lanes
    { x: 24, z: -32, rotY: -Math.PI / 2, w: 9.2, h: 6.8, d: 7.2, color: 0xf0cfa0 },
    { x: 24, z: -76, rotY: -Math.PI / 2, w: 9.4, h: 6.6, d: 7.2, color: 0xe2a898 },
    { x: 24, z: -116, rotY: -Math.PI / 2, w: 9.0, h: 7.0, d: 7.2, color: 0xd2e1e8 },
    { x: 46, z: -162, rotY: 0, w: 10.0, h: 6.8, d: 7.6, color: 0xebd9b8 },
    { x: 112, z: -50, rotY: 0, w: 9.6, h: 6.6, d: 7.4, color: 0xf2c89c },
    { x: 146, z: -50, rotY: 0, w: 9.4, h: 6.8, d: 7.2, color: 0xe4d6c4 },
    { x: 178, z: -36, rotY: -Math.PI / 2, w: 9.4, h: 6.8, d: 7.2, color: 0xd6e2d6 },
    { x: 182, z: -130, rotY: -Math.PI / 2, w: 9.6, h: 6.6, d: 7.4, color: 0xf0cfa0 },
    // SW residential lanes
    { x: -182, z: 78, rotY: Math.PI / 2, w: 9.6, h: 6.6, d: 7.4, color: 0xebd3a8 },
    { x: -146, z: 78, rotY: 0, w: 9.4, h: 6.8, d: 7.2, color: 0xe2ab96 },
    { x: -24, z: 86, rotY: -Math.PI / 2, w: 9.2, h: 6.6, d: 7.2, color: 0xf2dfb5 },
    { x: -24, z: 120, rotY: -Math.PI / 2, w: 9.4, h: 6.8, d: 7.4, color: 0xd7e3e6 },
    { x: -34, z: 176, rotY: Math.PI, w: 9.8, h: 6.8, d: 7.6, color: 0xe9b69e },
    { x: -116, z: 182, rotY: Math.PI, w: 10.2, h: 6.6, d: 7.6, color: 0xf0d6a8 },
    // SE residential lanes
    { x: 176, z: 24, rotY: -Math.PI / 2, w: 9.4, h: 6.8, d: 7.2, color: 0xe6d4bc },
    { x: 172, z: 68, rotY: -Math.PI / 2, w: 9.6, h: 6.6, d: 7.4, color: 0xeab49a },
    { x: 162, z: 124, rotY: -Math.PI / 2, w: 9.8, h: 6.8, d: 7.6, color: 0xd9e4d8 },
    { x: 126, z: 142, rotY: Math.PI, w: 10.0, h: 6.6, d: 7.6, color: 0xf2dfb5 },
    { x: 112, z: 176, rotY: Math.PI, w: 9.8, h: 6.6, d: 7.6, color: 0xe8c4a0 },
    { x: 34, z: 176, rotY: Math.PI, w: 9.8, h: 6.8, d: 7.6, color: 0xd8dfe8 },
  ],
  trees: [
    // GT Road avenues (strictly outside z ∈ [-7, +7])
    { x: -172, z: -12, species: 'neem', scale: 1.08 },
    { x: -132, z: -12, species: 'peepal', scale: 1.12 },
    { x: -84, z: -12, species: 'mango', scale: 1.08 },
    { x: -32, z: -12, species: 'neem', scale: 1.05 },
    { x: 24, z: -12, species: 'neem', scale: 1.06 },
    { x: 76, z: -12, species: 'peepal', scale: 1.12 },
    { x: 132, z: -12, species: 'mango', scale: 1.08 },
    { x: 174, z: -12, species: 'neem', scale: 1.1 },
    { x: -24, z: 12, species: 'neem', scale: 1.05 },
    { x: 84, z: 12, species: 'mango', scale: 1.05 },
    { x: 162, z: 12, species: 'peepal', scale: 1.1 },
    // Cross Road avenues (outside x ∈ [-5, +5])
    { x: -12, z: -146, species: 'peepal', scale: 1.18 },
    { x: -12, z: -90, species: 'mango', scale: 1.1 },
    { x: -12, z: -34, species: 'neem', scale: 1.06 },
    { x: 12, z: -152, species: 'mango', scale: 1.15 },
    { x: 12, z: -96, species: 'neem', scale: 1.08 },
    { x: 12, z: -38, species: 'peepal', scale: 1.12 },
    { x: -12, z: 38, species: 'mango', scale: 1.08 },
    { x: -12, z: 96, species: 'neem', scale: 1.08 },
    { x: -12, z: 152, species: 'peepal', scale: 1.14 },
    { x: 12, z: 38, species: 'peepal', scale: 1.12 },
    { x: 12, z: 96, species: 'mango', scale: 1.1 },
    { x: 12, z: 152, species: 'neem', scale: 1.1 },
    // Parks, memorial & temple perimeter shade trees
    { x: -114, z: -135, species: 'peepal', scale: 1.2 },
    { x: -26, z: -135, species: 'mango', scale: 1.16 },
    { x: 102, z: -82, species: 'peepal', scale: 1.2 },
    { x: 174, z: -102, species: 'mango', scale: 1.16 },
    { x: 74, z: -172, species: 'neem', scale: 1.14 },
    { x: 24, z: 86, species: 'peepal', scale: 1.18 },
    { x: 64, z: 88, species: 'mango', scale: 1.15 },
    { x: 148, z: 55, species: 'neem', scale: 1.14 },
    { x: 96, z: 135, species: 'peepal', scale: 1.2 },
    { x: 24, z: 135, species: 'mango', scale: 1.15 },
    { x: -58, z: 135, species: 'neem', scale: 1.16 },
    { x: -174, z: 135, species: 'peepal', scale: 1.18 },
  ],
};
