/**
 * Per-city declarative layout metadata for Indore (Madhya Pradesh — 400 × 400 m royal city).
 * Units: metres. y up, +x east, +z south (north is -z). Local origin (0,0).
 * Roads:
 *  - MG Road: east-west along z = 0, 14 m wide (z ∈ [-7, +7]).
 *  - Cross Road: north-south along x = 0, 10 m wide (x ∈ [-5, +5]).
 * River:
 *  - Khan River: east-west z ∈ [-78, -62], crossed by a bridge at x ∈ [-5, +5].
 */
export const INDORE_CITY_META = {
  id: 'indore',
  origin: [0, 0],
  roads: {
    eastWest: { z: 0, width: 14, label: 'MG Road' },
    northSouth: { x: 0, width: 10, label: 'Cross Road' },
  },
  river: {
    minZ: -78,
    maxZ: -62,
    bridgeHalfW: 5.5,
    label: 'Khan River',
  },
  landmarkFacts: {
    rajwada: {
      fact: 'Seven-storey Holkar palace blending Maratha, Mughal, and French architecture.',
      width: 44, depth: 28, height: 28, icon: 'heritage',
    },
    rajwada_garden: {
      fact: 'Chowk lawn honoring Devi Ahilyabai Holkar with a fountain and flower sellers.',
      width: 40, depth: 24, height: 3, icon: 'park',
    },
    sarafa_arch: {
      fact: 'Jewellery lane by day that transforms into a glowing night street-food market.',
      width: 60, depth: 20, height: 7, icon: 'food',
    },
    krishnapura_chhatris: {
      fact: 'Three carved Holkar stone cenotaphs rising beside the Khan River steps.',
      width: 40, depth: 20, height: 16, icon: 'heritage',
    },
    kanch_mandir: {
      fact: 'Jain mansion-temple whose interior dazzles with cut mirrors and coloured glass.',
      width: 20, depth: 20, height: 18, icon: 'worship', isWorship: true,
    },
    bada_ganpati: {
      fact: 'Devotional shrine housing a towering 8 m saffron-orange idol of Lord Ganesha.',
      width: 22, depth: 22, height: 14, icon: 'worship', isWorship: true,
    },
    gandhi_hall: {
      fact: 'Red-and-white Indo-Gothic town hall crowned by a live four-faced clock tower.',
      width: 44, depth: 26, height: 27, icon: 'heritage',
    },
    central_museum: {
      fact: 'Long colonnaded gallery displaying ancient Malwa stone sculptures.',
      width: 36, depth: 24, height: 10, icon: 'heritage',
    },
    dukan_56: {
      fact: 'Clean, lively avenue of 56 eateries serving poha, hot dogs, chaat, and shakes.',
      width: 70, depth: 22, height: 5, icon: 'food',
    },
    indore_junction: {
      fact: 'Indore’s bustling rail terminal — board the BDAY EXP here toward Khandwa.',
      width: 60, depth: 24, height: 10, icon: 'heritage',
    },
    lal_bagh_gate: {
      fact: 'Grand black-and-gold wrought iron gate modelled after Buckingham Palace gates.',
      width: 24, depth: 4, height: 9, icon: 'heritage',
    },
    lal_bagh_palace: {
      fact: 'European-style three-floor Holkar palace surrounded by formal rose gardens.',
      width: 70, depth: 40, height: 18, icon: 'heritage',
    },
    annapurna_temple: {
      fact: 'South Indian-style temple gateway adorned with colourful tiers and elephants.',
      width: 36, depth: 30, height: 18, icon: 'worship', isWorship: true,
    },
    khajrana_temple: {
      fact: 'Bright sacred Ganesha complex lined with marigold flower and sweet stalls.',
      width: 34, depth: 30, height: 16, icon: 'worship', isWorship: true,
    },
    city_mall: {
      fact: 'Modern glass-fronted shopping landmark north of the Khan River.',
      width: 40, depth: 30, height: 18, icon: 'heritage',
    },
    pipliyapala_lake: {
      fact: 'Expansive regional park lake with paddle boats and a breezy walking track.',
      width: 60, depth: 40, height: 0, icon: 'park',
    },
  },
  waterZones: [
    // Khan River split into West & East segments so Cross Road bridge (x ∈ [-5.5, 5.5]) is walkable!
    { id: 'khan_river_west', shape: 'box', x: -108, z: -70, hw: 102.5, hd: 7.4, label: 'Khan River' },
    { id: 'khan_river_east', shape: 'box', x: 108, z: -70, hw: 102.5, hd: 7.4, label: 'Khan River' },
    // Pipliyapala Lake Park (-60, 130), 60 × 40 m
    { id: 'pipliyapala_water', shape: 'box', x: -60, z: 130, hw: 28.4, hd: 18.4, label: 'Pipliyapala Lake' },
  ],
  worshipZones: [
    { id: 'indore_kanch_calm', name: 'Kanch Mandir Precinct', x: -100, z: -30, r: 15.0 },
    { id: 'indore_bada_ganpati_calm', name: 'Bada Ganpati Precinct', x: -150, z: -30, r: 16.0 },
    { id: 'indore_annapurna_calm', name: 'Annapurna Temple Precinct', x: -130, z: 110, r: 22.0 },
    { id: 'indore_khajrana_calm', name: 'Khajrana Ganesh Precinct', x: 130, z: -130, r: 22.0 },
  ],
  walkingLines: [
    { name: 'Priya', role: 'College Student', line: '“Extra Ratlami sev goes on literally everything in Indore!”' },
    { name: 'Ramesh Ji', role: 'Shopkeeper', line: '“Look up at Gandhi Hall’s clock tower—all four faces match the sky!”' },
    { name: 'Asha', role: 'Night Foodie', line: '“Toggle dusk or night and watch Sarafa Bazaar light up with food stalls!”' },
    { name: 'Vikram', role: 'Photographer', line: '“Golden hour glows beautifully off Rajwada’s seven wooden storeys.”' },
    { name: 'Neha', role: 'Tour Guide', line: '“Take the Cross Road bridge over Khan River to reach City Mall and Khajrana.”' },
    { name: 'Suresh', role: 'Historian', line: '“Devi Ahilyabai Holkar’s statue stands proudly in Rajwada Chowk Garden.”' },
  ],
  // Dense 2–4 floor shop-houses around Rajwada & Sarafa + lighter housing near ±170–188 m edges
  outerHouses: [
    // Dense Old Indore core lanes (west/south of Rajwada & near Sarafa)
    { x: -78, z: -28, rotY: Math.PI / 2, w: 9.0, h: 11.8, d: 7.4, color: 0xe6d4bc },
    { x: -78, z: -42, rotY: Math.PI / 2, w: 8.6, h: 9.4, d: 7.0, color: 0xd9bf9f },
    { x: -20, z: -49, rotY: 0, w: 8.6, h: 9.2, d: 7.0, color: 0xebd9c0 },
    { x: -58, z: -49, rotY: 0, w: 9.0, h: 11.6, d: 7.0, color: 0xdfb99b },
    { x: -124, z: -28, rotY: 0, w: 9.2, h: 9.6, d: 7.2, color: 0xe8d0b5 },
    { x: -124, z: -46, rotY: Math.PI, w: 8.4, h: 12.2, d: 7.0, color: 0xdac1a4 },
    { x: -78, z: 19, rotY: 0, w: 9.0, h: 9.4, d: 6.8, color: 0xe7d6be },
    { x: -94, z: 19, rotY: 0, w: 8.4, h: 11.8, d: 6.8, color: 0xdcb89b },
    { x: -110, z: 19, rotY: 0, w: 8.8, h: 9.0, d: 6.8, color: 0xecd8bf },
    { x: -126, z: 19, rotY: 0, w: 8.4, h: 12.0, d: 6.8, color: 0xd6b497 },
    { x: -140, z: 40, rotY: Math.PI / 2, w: 9.0, h: 9.4, d: 7.0, color: 0xe8d4ba },
    { x: -140, z: 58, rotY: Math.PI / 2, w: 8.6, h: 6.8, d: 6.8, color: 0xd9bf9f },
    { x: -112, z: 66, rotY: Math.PI, w: 9.0, h: 9.6, d: 7.0, color: 0xe5cfba },
    { x: -92, z: 66, rotY: Math.PI, w: 8.8, h: 11.8, d: 7.0, color: 0xdfd0ba },
    { x: -72, z: 66, rotY: Math.PI, w: 8.6, h: 9.4, d: 6.8, color: 0xdcb493 },
    { x: -50, z: 66, rotY: Math.PI, w: 8.8, h: 9.0, d: 6.8, color: 0xecdac3 },
    { x: -24, z: 60, rotY: -Math.PI / 2, w: 9.0, h: 11.2, d: 7.0, color: 0xe6d4bc },
    { x: -24, z: 78, rotY: -Math.PI / 2, w: 8.4, h: 9.2, d: 6.8, color: 0xdfb99b },
    // Mid-east busy lanes near Gandhi Hall & Chappan Dukan
    { x: 108, z: -26, rotY: 0, w: 8.8, h: 9.4, d: 7.0, color: 0xe8d4bc },
    { x: 108, z: -44, rotY: Math.PI, w: 8.6, h: 11.8, d: 7.0, color: 0xd6c2aa },
    { x: 40, z: 66, rotY: Math.PI, w: 9.0, h: 9.2, d: 7.0, color: 0xe9d8c2 },
    { x: 60, z: 66, rotY: Math.PI, w: 9.0, h: 6.8, d: 7.0, color: 0xd8c3aa },
    // North of Khan River modern residential blocks
    { x: -160, z: -120, rotY: 0, w: 12.0, h: 9.6, d: 9.0, color: 0xdce4ea },
    { x: -120, z: -132, rotY: 0, w: 11.5, h: 12.4, d: 8.6, color: 0xe6dfd3 },
    { x: -72, z: -126, rotY: Math.PI / 2, w: 12.2, h: 11.8, d: 8.8, color: 0xd5dfe6 },
    { x: -34, z: -134, rotY: 0, w: 11.6, h: 9.4, d: 8.6, color: 0xe8dfd0 },
    { x: -120, z: -170, rotY: 0, w: 10.6, h: 6.6, d: 8.0, color: 0xe9d9c2 },
    { x: -56, z: -172, rotY: 0, w: 10.8, h: 9.2, d: 8.2, color: 0xd9e1e6 },
    { x: 24, z: -172, rotY: 0, w: 11.2, h: 6.8, d: 8.4, color: 0xe6d4bc },
    { x: 92, z: -172, rotY: 0, w: 10.8, h: 6.8, d: 8.2, color: 0xe8e0d2 },
    { x: 174, z: -124, rotY: -Math.PI / 2, w: 10.6, h: 9.0, d: 8.0, color: 0xdbe3e8 },
    // Lighter outer housing east, west & south edges
    { x: -182, z: -30, rotY: Math.PI / 2, w: 9.6, h: 6.4, d: 7.4, color: 0xebd8bf },
    { x: -182, z: 36, rotY: Math.PI / 2, w: 9.8, h: 6.6, d: 7.6, color: 0xdfb99b },
    { x: -180, z: 108, rotY: Math.PI / 2, w: 10.0, h: 6.4, d: 7.6, color: 0xe6d4bc },
    { x: -136, z: 168, rotY: Math.PI, w: 10.2, h: 6.6, d: 7.8, color: 0xd9bf9f },
    { x: -56, z: 178, rotY: Math.PI, w: 10.4, h: 6.4, d: 7.8, color: 0xe8d9c5 },
    { x: 40, z: 168, rotY: Math.PI, w: 10.0, h: 6.6, d: 7.8, color: 0xdbe3e8 },
    { x: 116, z: 168, rotY: Math.PI, w: 10.2, h: 6.6, d: 7.8, color: 0xecdac3 },
    { x: 176, z: 110, rotY: -Math.PI / 2, w: 10.0, h: 6.6, d: 7.6, color: 0xe4d4be },
    { x: 178, z: -28, rotY: -Math.PI / 2, w: 10.0, h: 6.6, d: 7.6, color: 0xd8c3aa },
  ],
  trees: [
    // MG Road avenues (strictly outside z ∈ [-7, +7])
    { x: -170, z: -12, species: 'neem', scale: 1.05 },
    { x: -126, z: -12, species: 'neem', scale: 1.0 },
    { x: -72, z: -12, species: 'peepal', scale: 1.1 },
    { x: -16, z: -12, species: 'neem', scale: 1.0 },
    { x: 18, z: -12, species: 'neem', scale: 1.0 },
    { x: 108, z: -12, species: 'mango', scale: 1.05 },
    { x: 172, z: -12, species: 'neem', scale: 1.05 },
    { x: -164, z: 12, species: 'mango', scale: 1.05 },
    { x: -72, z: 12, species: 'neem', scale: 1.0 },
    { x: 16, z: 12, species: 'neem', scale: 1.0 },
    { x: 106, z: 12, species: 'peepal', scale: 1.05 },
    // Khan River banks
    { x: -155, z: -86, species: 'peepal', scale: 1.25 },
    { x: -95, z: -86, species: 'mango', scale: 1.15 },
    { x: -35, z: -86, species: 'neem', scale: 1.15 },
    { x: 25, z: -86, species: 'neem', scale: 1.15 },
    { x: 85, z: -86, species: 'peepal', scale: 1.2 },
    { x: 155, z: -86, species: 'mango', scale: 1.15 },
    { x: -155, z: -54, species: 'neem', scale: 1.1 },
    { x: -80, z: -54, species: 'mango', scale: 1.08 },
    { x: 16, z: -54, species: 'neem', scale: 1.05 },
    { x: 104, z: -54, species: 'peepal', scale: 1.18 },
    { x: 166, z: -54, species: 'mango', scale: 1.12 },
    // Lal Bagh rose garden & Pipliyapala Lake perimeter
    { x: 52, z: 96, species: 'mango', scale: 1.2 },
    { x: 52, z: 126, species: 'peepal', scale: 1.25 },
    { x: 148, z: 96, species: 'mango', scale: 1.2 },
    { x: 148, z: 126, species: 'neem', scale: 1.15 },
    { x: -98, z: 122, species: 'peepal', scale: 1.2 },
    { x: -98, z: 144, species: 'mango', scale: 1.18 },
    { x: -22, z: 122, species: 'neem', scale: 1.15 },
    { x: -22, z: 144, species: 'mango', scale: 1.12 },
    // Outer temples & mall edges
    { x: -160, z: 112, species: 'peepal', scale: 1.22 },
    { x: -130, z: 136, species: 'mango', scale: 1.12 },
    { x: 96, z: -134, species: 'neem', scale: 1.15 },
    { x: 162, z: -134, species: 'peepal', scale: 1.2 },
    { x: 12, z: -134, species: 'mango', scale: 1.1 },
    { x: 70, z: -134, species: 'neem', scale: 1.1 },
  ],
};
