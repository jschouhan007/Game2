/**
 * Complete verified catalog of all 57 low-poly modular GLB assets from the
 * Polyfork "Little Tokyo" kit (japanese-suburban-city-street-baa482).
 *
 * Streamed directly from https://polyfork.dev/cdn/<slug>.glb (CORS enabled,
 * ~3-5 MB total across the entire kit) — zero local repository bloat.
 */

export const POLYFORK_CDN_BASE = 'https://polyfork.dev/cdn';

// [slug, title, category, w, h, d] — native kit grid is 4m x 4m
const RAW = [
  // Modular Ground & Road Tiles (4)
  ['asphalt-road-tile-f6593c', 'Asphalt Road Tile', 'tile', 4, 2, 4],
  ['pavement-tile-8a9740', 'Pavement Tile', 'tile', 4, 2, 4],
  ['alley-concrete-tile-56117b', 'Alley Concrete Tile', 'tile', 4, 2, 4],
  ['tram-track-tile-f3c69a', 'Tram Track Tile', 'tile', 4, 2, 4],

  // Hero Buildings & Structures (11)
  ['convenience-store-c30e1d', 'Convenience Store', 'building', 8, 4.42, 4],
  ['two-storey-shophouse-183790', 'Two-Storey Shophouse', 'building', 4, 8.71, 4],
  ['three-storey-shophouse-2f6378', 'Three-Storey Shophouse', 'building', 4, 10.4, 4],
  ['wide-shophouse-089f20', 'Wide Shophouse', 'building', 8, 8.6, 4],
  ['corner-shophouse-ad15c2', 'Corner Shophouse', 'building', 4, 8.6, 4],
  ['apartment-block-6445af', 'Apartment Block', 'building', 12, 10.0, 4],
  ['bathhouse-4ac41a', 'Bathhouse', 'building', 8, 12.0, 8],
  ['amusement-parlour-7eb45f', 'Amusement Parlour', 'building', 8, 10.42, 4],
  ['alley-bar-hut-3e41f8', 'Alley Bar Hut', 'building', 4, 4.0, 4],
  ['ramen-yatai-stall-53974b', 'Ramen Yatai Stall', 'building', 4, 3.2, 2.4],
  ['small-shrine-hall-cb8b25', 'Small Shrine Hall', 'shrine', 4, 4.6, 4],

  // Shinto Shrine & Garden Precinct (7)
  ['torii-gate-402f30', 'Torii Gate', 'shrine', 2.6, 4.19, 2.0],
  ['guardian-lion-statue-5bde18', 'Guardian Lion Statue', 'shrine', 1.2, 2.0, 1.4],
  ['stone-lantern-d56d0a', 'Stone Lantern', 'shrine', 0.9, 2.2, 0.9],
  ['purification-basin-93d3e5', 'Purification Basin', 'shrine', 2.4, 2.6, 1.8],
  ['offering-box-c85bd3', 'Offering Box', 'shrine', 1.6, 1.0, 1.0],
  ['stone-fence-panel-56d138', 'Stone Fence Panel', 'shrine', 4.0, 1.6, 0.5],
  ['garden-rock-2d3b51', 'Garden Rock', 'nature', 1.4, 0.9, 1.2],

  // Nature (1)
  ['cherry-blossom-tree-3f7ab7', 'Cherry Blossom Tree', 'nature', 3.58, 5.5, 3.31],

  // Vehicles & Transit (5)
  ['city-tram-0d092d', 'City Tram', 'vehicle', 2.4, 4.32, 8.0],
  ['city-taxi-eefa91', 'City Taxi', 'vehicle', 2.0, 2.69, 4.4],
  ['kei-van-211ed5', 'Kei Van', 'vehicle', 1.8, 2.1, 3.4],
  ['delivery-moped-1aa2ce', 'Delivery Moped', 'vehicle', 0.8, 1.3, 1.9],
  ['city-bicycle-5b67d1', 'City Bicycle', 'vehicle', 0.6, 1.1, 1.7],

  // Characters (3)
  ['salaryman-commuter-4170c1', 'Salaryman Commuter', 'character', 2.0, 2.71, 2.0],
  ['school-student-385134', 'School Student', 'character', 1.6, 2.4, 1.6],
  ['shopkeeper-be5547', 'Shopkeeper', 'character', 1.6, 2.5, 1.6],

  // Street Furniture, Signage & Infrastructure (19)
  ['vertical-kanji-signboard-cc5162', 'Vertical Kanji Signboard', 'sign', 0.6, 3.2, 0.9],
  ['sandwich-board-sign-cb5e7c', 'Sandwich Board Sign', 'sign', 0.7, 1.1, 0.6],
  ['noren-curtain-7b9e53', 'Noren Curtain', 'prop', 2.0, 0.8, 0.2],
  ['paper-lantern-3387e9', 'Paper Lantern', 'prop', 0.5, 0.7, 0.5],
  ['vending-machine-471c29', 'Vending Machine', 'prop', 1.2, 2.0, 0.9],
  ['red-post-box-f12045', 'Red Post Box', 'prop', 0.6, 1.4, 0.6],
  ['street-bin-770173', 'Street Bin', 'prop', 0.8, 1.1, 0.6],
  ['street-lamp-29f365', 'Street Lamp', 'street', 0.5, 4.8, 0.8],
  ['traffic-signal-2a517e', 'Traffic Signal', 'street', 0.8, 5.2, 1.4],
  ['utility-pole-574130', 'Utility Pole', 'street', 1.4, 8.2, 0.8],
  ['convex-traffic-mirror-a64d15', 'Convex Traffic Mirror', 'street', 0.8, 3.0, 0.8],
  ['guardrail-section-68c3c4', 'Guardrail Section', 'street', 4.0, 0.9, 0.3],
  ['bicycle-parking-rack-282058', 'Bicycle Parking Rack', 'street', 2.6, 0.9, 1.2],
  ['wooden-bench-661da4', 'Wooden Bench', 'street', 1.8, 0.9, 0.7],
  ['traffic-cone-247748', 'Traffic Cone', 'street', 0.45, 0.75, 0.45],
  ['flower-planter-550bfb', 'Flower Planter', 'prop', 1.2, 0.9, 0.6],
  ['potted-shrub-43bd21', 'Potted Shrub', 'prop', 0.8, 1.1, 0.8],
  ['beverage-crate-c195c9', 'Beverage Crate', 'prop', 0.7, 0.5, 0.5],
  ['plastic-drum-da992f', 'Plastic Drum', 'prop', 0.6, 0.9, 0.6],

  // Architectural Walls & Building Detail Parts (7)
  ['concrete-block-wall-02c715', 'Concrete Block Wall', 'detail', 4.0, 1.8, 0.4],
  ['fabric-awning-4d6acc', 'Fabric Awning', 'detail', 4.0, 0.9, 1.4],
  ['air-con-unit-9fadc2', 'Air-Con Unit', 'detail', 0.9, 0.7, 0.5],
  ['external-staircase-89f471', 'External Staircase', 'detail', 2.0, 4.0, 3.8],
  ['meter-box-1e6e42', 'Meter Box', 'detail', 0.6, 0.8, 0.35],
  ['roller-shutter-c58b4f', 'Roller Shutter', 'detail', 3.4, 2.6, 0.25],
  ['tiled-roof-section-6f1121', 'Tiled Roof Section', 'detail', 4.0, 1.6, 4.0],
];

export const LITTLE_TOKYO_MODELS = RAW.map(([slug, title, cat, w, h, d]) => ({
  slug,
  title,
  cat,
  w,
  h,
  d,
  url: `${POLYFORK_CDN_BASE}/${slug}.glb`,
}));

export const LITTLE_TOKYO_MAP = Object.fromEntries(
  LITTLE_TOKYO_MODELS.map((m) => [m.slug, m])
);

export const LITTLE_TOKYO_TOTAL = LITTLE_TOKYO_MODELS.length;
