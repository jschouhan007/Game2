/**
 * Per-city declarative layout metadata for Eastwood Village (280 × 280 m open-air high street).
 * Located on the Jalandhar–Phagwara highway — European-inspired evening promenade plus
 * Rangla Punjab Haveli next door and Jaiuu's Birthday Finale on the Celebration Lawn.
 * Units: metres. y up, +x east, +z south (north is -z). Local origin (0,0).
 * Roads:
 *  - Highway: east-west along z = 100, 16 m wide (z ∈ [92, 108]).
 *  - High Street (car-free): north-south along x = 0, 18 m wide (x ∈ [-9, +9], z ∈ [-60, +70]).
 * All shop, café, cinema, and food-court names are original made-up names only.
 */
export const EASTWOOD_CITY_META = {
  id: 'eastwood',
  origin: [0, 0],
  roads: {
    highway: { z: 100, width: 16, label: 'Jalandhar–Phagwara Highway' },
    highStreet: { x: 0, width: 18, zStart: 70, zEnd: -60, label: 'Eastwood High Street' },
  },
  landmarkFacts: {
    eastwood_arch: {
      fact: 'Grand illuminated archway welcoming families from the Jalandhar–Phagwara highway.',
      width: 26, depth: 4, height: 10, icon: 'heritage',
    },
    eastwood_parking: {
      fact: 'Spacious evening parking plaza with crisp painted bays, bollards, and warm lamps.',
      width: 80, depth: 30, height: 2, icon: 'heritage',
    },
    eastwood_west_shops: {
      fact: 'Two-floor pastel European storefronts with shutters, awnings, flower boxes, and Gully Brew House.',
      width: 16, depth: 110, height: 10, icon: 'food',
    },
    eastwood_east_shops: {
      fact: 'Boutique European terrace lined with outdoor café tables, fairy lights, and Artisan Bakery.',
      width: 16, depth: 110, height: 10, icon: 'food',
    },
    plaza_fountain: {
      fact: 'Colour-shifting centerpiece fountain ringed by teak benches—the favourite evening photo spot.',
      width: 10, depth: 10, height: 4, icon: 'park',
    },
    eastwood_food_court: {
      fact: 'Open-air dining court with warm pergolas, Tandoor Craft, Waffle Terrace, Fizz Bar, and Banyan Leaf Roasters.',
      width: 40, depth: 30, height: 8, icon: 'food',
    },
    eastwood_cinema: {
      fact: 'Art-deco multiplex glowing with chasing marquee bulbs and original hand-painted movie posters.',
      width: 44, depth: 36, height: 14, icon: 'heritage',
    },
    play_zone: {
      fact: 'Family lawn with colourful mini rides and a rideable toy train looping around the garden.',
      width: 60, depth: 50, height: 6, icon: 'park',
    },
    celebration_lawn: {
      fact: 'Fairy-lit event lawn hosting the live stage and Jaiuu’s Starry Birthday Gazebo finale!',
      width: 90, depth: 50, height: 4, icon: 'heritage',
    },
    rangla_punjab: {
      fact: 'Heritage village next door: mud-plaster haveli, charpoys, well, puppets, pottery, weaving, bhangra stage, and golden mustard fields.',
      width: 70, depth: 60, height: 9, icon: 'heritage',
    },
  },
  waterZones: [
    { id: 'ew_plaza_fountain', shape: 'cyl', x: 0, z: -10, r: 4.5 },
  ],
  worshipZones: [],
  walkingLines: [
    { name: 'Riya', role: 'Evening Stroller', line: '“Those pastel facades feel straight out of Europe—try Gully Brew House!”' },
    { name: 'Karan', role: 'Cinema Buff', line: '“The marquee lights look magical right before the evening show!”' },
    { name: 'Sonal', role: 'Pastry Fan', line: '“Chef Aarav’s berry croissants on the East Row vanish in minutes!”' },
    { name: 'Nikhil', role: 'Foodie', line: '“Waffle Terrace and Banyan Leaf Roasters inside the Food Court are unbeaten.”' },
    { name: 'Gurpreet', role: 'Folk Dancer', line: '“Come watch the bhangra stage and puppet show inside Rangla Punjab Haveli!”' },
    { name: 'Aditi', role: 'Party Guest', line: '“Jaiuu is waiting right under the fairy lights on the Celebration Lawn!”' },
  ],
  outerHouses: [],
  trees: [
    // Framing the highway & south perimeter
    { x: -124, z: 124, kind: 'neem', s: 1.15 },
    { x: -84, z: 126, kind: 'peepal', s: 1.1 },
    { x: -42, z: 124, kind: 'mango', s: 1.05 },
    { x: 42, z: 124, kind: 'neem', s: 1.1 },
    { x: 86, z: 124, kind: 'peepal', s: 1.15 },
    { x: 124, z: 124, kind: 'mango', s: 1.08 },
    // West flank (clear of Parking & Play Zone)
    { x: -120, z: 70, kind: 'neem', s: 1.12 },
    { x: -116, z: 36, kind: 'peepal', s: 1.08 },
    { x: -116, z: -2, kind: 'mango', s: 1.1 },
    { x: -116, z: -40, kind: 'neem', s: 1.1 },
    { x: -110, z: -78, kind: 'peepal', s: 1.18 },
    { x: -80, z: -98, kind: 'mango', s: 1.14 },
    { x: -64, z: -56, kind: 'neem', s: 0.96 },
    // South-east plaza pocket (clear of Highway & Cinema)
    { x: 42, z: 68, kind: 'peepal', s: 1.05 },
    { x: 74, z: 68, kind: 'mango', s: 1.1 },
    { x: 108, z: 68, kind: 'neem', s: 1.12 },
    { x: 112, z: 24, kind: 'peepal', s: 1.08 },
    { x: 108, z: -26, kind: 'mango', s: 1.1 },
    // North edge flanking Celebration Lawn (clear of Rangla Punjab Haveli)
    { x: -122, z: -124, kind: 'neem', s: 1.16 },
    { x: -72, z: -130, kind: 'peepal', s: 1.1 },
    { x: 52, z: -130, kind: 'mango', s: 1.05 },
    // Between High Street & Play Zone / West Row
    { x: -36, z: -50, kind: 'neem', s: 0.95 },
    { x: -36, z: 42, kind: 'peepal', s: 0.95 },
    // Between East Row & Cinema/Food Court
    { x: 36, z: 32, kind: 'mango', s: 0.92 },
    { x: 36, z: -54, kind: 'neem', s: 0.94 },
  ],
};
