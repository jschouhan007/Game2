# Operation: Find Jaiuu! — Complete Technical & World Audit Report (Parts 1–5)

- **Generated:** 2026-12-28
- **Audit Scope:** Strictly read-only inspection of the current codebase (no game code modified, added, or deleted).
- **Note on Compilation:** Compiled into a single file containing **Part 1 (Sections 1–2)**, **Part 2 (Section 3A–3B)**, **Part 3 (Section 3C–3E)**, **Part 4 (Sections 4–5)**, and **Part 5 (Sections 6–8)**. All measurements, paths, coordinates, line numbers, and static counts below are verified directly against the current repository files. Runtime GPU metrics that could not be profiled without a headless GPU browser are explicitly marked **`not measured`**.

---

# Part 1 of 5 — Sections 1 & 2: TECH & ASSETS

## 1. TECH

### Engine & Libraries (from `package.json`)
| Package | Version | Role |
| --- | --- | --- |
| `three` | `^0.188.0` | WebGL 3D engine |
| `react` / `react-dom` | `^19.0.1` | UI shell and HUD overlays |
| `vite` | `^8.3.0` | Dev server & production bundler |
| `@vitejs/plugin-react` | `^6.1.1` | React Vite plugin |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.3` | Utility CSS styling |
| `lucide-react` | `^0.546.0` | UI icon set |
| `@google/genai` | `^2.4.0` | Pre-installed dependency (not used in active gameplay runtime) |
| `express` | `^4.21.2` | Pre-installed dependency (Vite SPA scripts only: `dev: vite --port=3000 --host=0.0.0.0`) |
| `dotenv` | `^17.2.3` | Pre-installed dependency |
| `typescript` | `^7.0.2` (dev) | Type checking (`lint: tsc --noEmit`) |
| `tsx` / `esbuild` / `autoprefixer` | `^4.21.0` / `^0.25.0` / `^10.4.21` (dev) | Tooling |
| `@types/three` | `^0.188.0` | Three.js types |
| `@types/react` / `@types/react-dom` / `@types/node` / `@types/express` | `^19.3.0` / `^19.3.0` / `^22.14.0` / `^4.17.21` | Type definitions |

- **HTML & fonts (`index.html`):** Title `Operation: Find Jaiuu!`, Google Fonts (`Fraunces` and `Plus Jakarta Sans`), root mount `/src/main.tsx`.
- **Stale metadata (`metadata.json`):** Still carries the old prototype name **`"JEETU: The Little World of Wonders"`** and description referencing Mochi the bunny and seven floating islands.

### Complete Active File List (`src/` — 30,479 lines total)
| File | Lines | Purpose |
| --- | ---: | --- |
| `src/main.tsx` | 10 | React entry point |
| `src/index.css` | 98 | Global Tailwind CSS & font/animation utilities |
| `src/App.tsx` | 156 | Hosts Three.js `<canvas>`, mounts `GameEngine`, binds HUD actions |
| `src/engine/GameEngine.js` | 4,832 | Core loop, renderer, input, camera, travel, quests, physics, colliders, UI state sync, save/load (`localStorage`) |
| `src/config/storyConfig.js` | 1,202 | Master story config (cities, landmarks, quests, notes, chests, photos, polaroids, gifts, letter) |
| `src/config/cities/index.js` | 17 | Aggregates per-city metadata into `CITY_META_BY_ID` |
| `src/config/cities/betma.js` | 151 | Declarative roads, water zones, worship zones, walking lines, outer houses, trees & facts for Betma |
| `src/config/cities/indore.js` | 199 | Same metadata for Indore |
| `src/config/cities/khandwa.js` | 208 | Same metadata for Khandwa |
| `src/config/cities/jalandhar.js` | 179 | Same metadata for Jalandhar |
| `src/config/cities/eastwood.js` | 106 | Same metadata for Eastwood Village (uses `{ kind, s }` tree schema instead of `{ species, scale }`) |
| `src/config/cities/test_town.js` | 87 | Sandbox preview town config for shared `TownshipKit` |
| `src/scenes/CityBuilder.js` | 10,101 | Monolithic procedural builder for all 5 cities + `test_town`, day/night cycle, benches, colliders, lights, signs, rides |
| `src/scenes/TownshipKit.js` | 1,043 | Shared procedural houses, shops, trees, arched gates, shikhara spires, painted sign textures & instanced props |
| `src/scenes/ProceduralTextures.js` | 647 | Offscreen Canvas2D procedural albedo/bump textures (`grassField`, `cobblestone`, `asphalt`, `ballastGravel`, `platformConcrete`, `corrugatedRoof`, `sandstone`, `brick`, `terracottaTiles`, `woodGrain`, `cowHide`, `tntFace`, `clockDial`, `signBoard`, cake tiers, `stainedGlass`, `oceanWater`) |
| `src/scenes/Characters.js` | 2,232 | Procedural rigs: Jeetu, Jeetu the Cow, Jaiuu, NPCs, gift dishes, TNT crate, porcupine, cupcake, treasure chest |
| `src/scenes/BusSystem.js` | 419 | Procedural AC Express intercity bus with openable pneumatic door, interior cockpit, and seated waving Jeetu |
| `src/scenes/TrainSystem.js` | 641 | Procedural steam locomotive + tender + passenger coaches (`BDAY EXP`) with sliding door and seated waving Jeetu |
| `src/scenes/LivingWorld.js` | 1,188 | Ring traffic, sky birds, hand carts, rain streaks, walking villagers, pigeons, steam/incense, motes, bunting, sticky notes |
| `src/scenes/Map3DScene.js` | 748 | Interactive 3D India relief map rendered with `OrbitControls` and `FogExp2` |
| `src/scenes/FinaleScene.js` | 331 | Eastwood birthday finale stage, starry gazebo, excuse bubbles, cake, fireworks |
| `src/scenes/FootballGround.js` | 211 | Playable football pitch mini-scene (Khandwa) |
| `src/scenes/RadhaKrishnaShrine.js` | 1,095 | Detailed walk-in shrine interior/altar |
| `src/scenes/FootstepGuide.js` | 193 | Visual footstep guidance trail |
| `src/audio/SoundEngine.js` | 1,413 | 100% procedural Web Audio synthesis (ambience, city loops, temple music, SFX, 5 photo tunes) |
| `src/ui/HUD.jsx` | 2,499 | Complete UI shell: title, storybook intro, minimap, top bar, joystick, action buttons, modals, journal, wardrobe, settings, finale, quest chip, guide banner, memory photos |
| `src/ui/CityMiniGame.jsx` | 385 | Four 15-second 2D mini-games (`chai_pour`, `sev_toss`, `jalebi_swirl`, `kite_catch`) |
| `src/ui/LoadingScreen.jsx` | 88 | Loading transition overlay |

### Dead / Legacy Files Still Present in Repository
- `src/game/` (13 unused `.ts` files from an earlier prototype: `GameEngine.ts`, `worldBuilders.ts`, `welcomeGardenBuilder.ts`, `memoryMeadowsBuilder.ts`, `openLandBuilder.ts`, `birthdayFinaleScene.ts`, `characters.ts`, `externalAssets.ts`, `level1Quest.ts`, `physics.ts`, `props.ts`, `textures.ts`, `waterSystem.ts`).
- `src/data/` (4 unused `.ts` files: `birthdayFinaleConfig.ts`, `defaultContent.ts`, `guideQuestsConfig.ts`, `worlds.ts`).
- `src/components/` (16 legacy `.tsx` files; `App.tsx` only mounts active `src/ui/*` components plus boundary if referenced).
- `src/types/game.ts`, `src/utils/audio.ts`, `src/utils/birthdayAudio.ts`, `src/utils/storage.ts` (vs active `storage.js`).
- `.backup_pre_ph_replace/` backup folder in workspace root.
- `public/assets/maps/` (**17 MB** of unused prototype realm PNGs: `00_world_overview.png` through `07_birthday_kingdom.png`).
- `public/assets/quaternius/medieval_village/` (`README.md` + `manifest.json` only — **`"models": []`**, zero actual `.glb` files present).

### How Cities Load & How Buildings Are Generated
- `GameEngine.loadCity(idx)` invokes `this.cityBuilder.buildCity(city, this.scene)` (`GameEngine.js:436`).
- `CityBuilder.js` dispatches by `city.id` (`CityBuilder.js:262–287`) to six hardcoded monolithic methods: `_buildTestTown`, `_buildBetmaMalwaTown`, `_buildIndoreRoyalCity`, `_buildKhandwaTownOfKunds`, `_buildJalandharPunjabiCity`, `_buildEastwoodHighStreet`.
- Every building, wall, dome, arch, sign, bench, stall, and prop is constructed procedurally in JavaScript using Three.js primitives (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`, `ConeGeometry`, `TorusGeometry`, `PlaneGeometry`, etc.) — zero imported 3D model files.
- `storyConfig.js:907–925` merges declarative metadata from `CITY_META_BY_ID` (`origin`, `waterZones`, `worshipZones`, `walkingLines`, `outerHouses`, `landmarkFacts`), **but omits `meta.trees`**, silently dropping all **160** declarative city trees.

### Lighting, Shadows, Materials, Textures, Camera & Controls
- **Renderer (`GameEngine.js:274–304`):** `WebGLRenderer({ antialias: true })`, `pixelRatio` clamped to `1` on mobile/low path and `Math.min(window.devicePixelRatio || 1, 2)` on desktop, `PCFSoftShadowMap`, `ACESFilmicToneMapping` (`exposure = 1.02`), **no `UnrealBloomPass`**.
- **Environment map:** Generated procedurally once via `PMREMGenerator.fromScene(new RoomEnvironment(), 0.04)` (`GameEngine.js:301–302`).
- **Fog:** `THREE.FogExp2(preset.fog, preset.fogDensity)` per city (`CityBuilder.js:248`), `FogExp2(0x13202e, 0.0085)` on 3D map, `Fog(0xb6dcf2, 18, 62)` on scenic window ride.
- **Shadows:** Fixed `2048×2048` directional sun shadow map per city (`CityBuilder.js:295, 709, 862, 1779+`) with static orthographic frustums (`±56` in Test Town, `±78` default, `±95` in Betma, `far` up to `360` in Indore).
- **Lights:** Directional sun + hemisphere/ambient fill + `19` static `PointLight` declarations in `CityBuilder.js` (6 directly in Eastwood) plus point lights in `TownshipKit` (1), `BusSystem` (1), `TrainSystem` (1), `FinaleScene` (1), `RadhaKrishnaShrine` (4). Zero `SpotLight`.
- **Materials & Textures:** `MeshStandardMaterial` / `MeshBasicMaterial` created inline (heavy duplication: `49–64` `new Mesh*Material` calls per city section + `154` in `Characters.js`). All textures are synthesized in memory via Canvas2D (`ProceduralTextures.js` + `TownshipKit.getPaintedSignTex`).
- **Camera & Controls:**
  - Third-person orbit camera (`camYaw`, `camPitch`, `camDist = 11.5` default, `pointer` drag look, scroll wheel zoom).
  - Keyboard: `WASD`/Arrows, `Space` (Jump/Double-jump), `Shift`/`X`/`K` (Dash), `E`/`Enter` (Interact), `M` (3D Map), `C` (Call cow).
  - Mobile/Touch: On-screen `Joystick360` + Jump/Dash/Cow/Interact buttons.
  - 3D India Map: `OrbitControls` (`three/examples/jsm/controls/OrbitControls.js`).

---

## 2. ASSETS

- **Can this project load external GLB/GLTF models, textures, and HDRIs?**
  - **Yes, technically supported by Vite + Three.js**, and `vite.config.ts` even pre-bundles `GLTFLoader`, `HDRLoader`, `EffectComposer`, `RenderPass`, `OutputPass`, and `UnrealBloomPass` in `optimizeDeps.include`.
  - **No, currently unused in active code:** Zero calls to `GLTFLoader`, `HDRLoader`, `RGBELoader`, or `EXRLoader` exist anywhere in active `src/engine/`, `src/scenes/`, or `src/ui/`.
  - **Asset scan of `public/`:** Zero `.glb`, `.gltf`, `.hdr`, `.exr`, `.mp3`, `.wav`, or `.ogg` files exist in `public/`. `public/assets/quaternius/medieval_village/manifest.json` explicitly lists `"models": []`.
- **Upload vs URL:**
  - Local files dropped into `public/` (or `src/assets/` copied into `dist/src/assets/` by the custom `copy-unbundled-src-assets` plugin in `vite.config.ts`) load via relative Vite URLs without CORS issues.
  - External HTTPS URLs work **only** if the host sends valid CORS headers (`Access-Control-Allow-Origin`).
- **Current bundled images (`src/assets/images/`):** 7 `.jpg` files (`guide_avatar_*`, `museum_blossom_walk_*`, `museum_cozy_cafe_*`, `museum_floating_lanterns_*`, `museum_golden_hour_*`, `museum_lavender_picnic_*`, `museum_sparklers_night_*`). The 5 hidden floating memory photos reuse those sample images.
- **Size & practical limits:**
  - Repo currently carries **17 MB** under `public/assets/` (almost entirely unused legacy `public/assets/maps/`).
  - No enforced build hard limit on `.glb`/texture size in `vite.config.ts`, though mobile WebGL memory/load time practically caps models at low-to-moderate polycounts with Draco/Meshopt compression and `512–1024px` textures.

---

# Part 2 of 5 — Section 3A & 3B: BETMA & INDORE

## 3A. Betma (`townRadius = 120`, 28 declarative trees dropped, 14 box + 3 cyl colliders)

### Roads (`src/config/cities/betma.js`)
| Name | Orientation / Axis | Center | Width | Range |
| --- | --- | --- | ---: | --- |
| Indore–Ahmedabad Road | East–West | `z = 0` | `12 m` | full width (`-120..120`) |
| Bazaar Street | North–South | `x = 0` | `8 m` | full length (`-120..120`) |

### Water Zones
- `betma_talab` (`box`, center `(65, -65)`, `hw=23.6, hd=18.6`, Town Talab)
- `betma_sarovar` (`box`, center `(-60, -43)`, `hw=5.1, hd=5.1`, Sarovar)

### Buildings & Landmarks (`storyConfig.js` + `betma.js` + `CityBuilder.js:996–1700`)
| Name | Type | (x, z) | W × D | Construction Notes |
| --- | --- | --- | --- | --- |
| Gurudwara Betma Sahib | `gurudwara_betma` | `(-60, -55)` | `44 × 36` | Procedural arched gate (`TownshipKit.createArchedGate`), domes, golden entrances, Sarovar courtyard & fish pond |
| Langar Hall | `langar_hall` | `(-60, -95)` | `30 × 18` | Procedural hall (`~7m` high) with serving rows & seated figures; calm zone & quest step |
| Town Talab | `town_talab` | `(65, -65)` | `50 × 40` | Procedural pond plane + animated circling ducks (`talabDucks`) |
| Talab Shiv Temple | `betma_mandir` | `(65, -30)` | `14 × 14` | Procedural shikhara shrine (`~12m` high) with marigold garland beads, faces south |
| Bus Stand | `bus_stand` | `(35, -18)` | `15 × 12` | Procedural airy tin shed (`~5m` high) + ticket booth; AC Express bus trigger |
| Bhoj History Pavilion | `bhoj_pavilion` | `(-30, -18)` | `8 × 8` | Small procedural pavilion (`~4m` high); copper plate quest location |
| Bazaar West Row | `bazaar_west` | `(-14, 55)` | `10 × 70` | Procedural row (`~6m` high) facing east (`+X`) |
| Bazaar East Row | `bazaar_east` | `(14, 55)` | `10 × 70` | Procedural row (`~6m` high) facing west (`-X`); includes Raju Tea Stall bench (`6.8, 32.8`) |
| Weekly Haat Ground | `weekly_haat` | `(55, 45)` | `44 × 34` | Open market ground with procedural stalls (`~3m` high) |
| Jain Mandir | `jain_mandir` | `(-45, 35)` | `18 × 18` | Procedural marble-toned shrine (`~12m` high) |
| Town School | `town_school` | `(-70, 75)` | `40 × 26` | Procedural school block (`~8m` high) |
| Family House Plot | `family_plot` | `(90, 85)` | `20 × 20` | Decorated empty plot with arched gate & mango sapling |

- **NPCs / Pickups:** `raju` (Raju Chaiwala, `7.4, 28.5`), `jeetu_cow` (`26.5, 18.5`), `note_betma_1 (-26, -24)`, `note_betma_2 (6, 46)`, `betma_chest_1 (-30, -10)`, `betma_chest_2 (42, -32)`, `photo_betma (12, -26, betma_flute)`.
- **Verified issues / notes:** All **28** declarative trees in `betma.js` are dropped because `storyConfig.js:907–915` omits `meta.trees`. Only `2` hardcoded `createTree()` calls appear in Betma's builder block. `waterColliders` are never enforced by `GameEngine.js`.

---

## 3B. Indore (`townRadius = 200`, 36 declarative trees dropped, 20 box + 1 cyl colliders)

### Roads (`src/config/cities/indore.js`)
| Name | Orientation / Axis | Center | Width | Range |
| --- | --- | --- | ---: | --- |
| MG Road | East–West | `z = 0` | `14 m` | full width (`-200..200`) |
| Cross Road | North–South | `x = 0` | `10 m` | full length (`-200..200`) |

### Water Zones
- `khan_river_west` (`box`, `(-108, -70)`, `hw=102.5, hd=7.4`)
- `khan_river_east` (`box`, `(108, -70)`, `hw=102.5, hd=7.4`)
- `pipliyapala_water` (`box`, `(-60, 130)`, `hw=28.4, hd=18.4`)

### Buildings & Landmarks (`storyConfig.js` + `indore.js` + `CityBuilder.js:1907–2688`)
| Name | Type | (x, z) | W × D | Construction Notes |
| --- | --- | --- | --- | --- |
| Rajwada Palace | `rajwada` | `(-40, -30)` | `44 × 28` | Procedural 7-tier facade (`~28m` high) |
| Rajwada Chowk Garden | `rajwada_garden` | `(-40, 22)` | `40 × 24` | Open park garden (`~3m`) |
| Sarafa Bazaar | `sarafa_arch` | `(-95, 40)` | `60 × 20` | Procedural archway + day↔night stalls (`~7m`); auto-night trigger (`r=36`); Sarafa Halwai bench (`-90.5, 29.2`) |
| Krishnapura Chhatris | `krishnapura_chhatris` | `(45, -48)` | `40 × 20` | Procedural spires via `kit.createShikhara` (`~16m`) |
| Kanch Mandir | `kanch_mandir` | `(-100, -30)` | `20 × 20` | Procedural glass/mirror temple (`~18m`) |
| Bada Ganpati | `bada_ganpati` | `(-150, -30)` | `22 × 22` | Procedural shrine (`~14m`) |
| Gandhi Hall | `gandhi_hall` | `(70, -23)` | `44 × 26` | Procedural clock-tower hall (`~27m`) |
| Central Museum | `central_museum` | `(140, -30)` | `36 × 24` | Procedural museum block (`~10m`) |
| Chappan Dukan | `dukan_56` | `(60, 35)` | `70 × 22` | Procedural dual-row street-food stalls (`~5m`); Chappan bench (`55.5, 23.6`) |
| Indore Junction | `indore_junction` | `(150, 30)` | `60 × 24` | Procedural station building & platform (`~10m`); opens bus/train chooser modal |
| Lal Bagh Gate | `lal_bagh_gate` | `(100, 70)` | `24 × 4` | Procedural gate with gold torus crest arch (`~9m`) |
| Lal Bagh Palace | `lal_bagh_palace` | `(100, 110)` | `70 × 40` | Procedural palace massif (`~18m`) |
| Annapurna Temple | `annapurna_temple` | `(-130, 110)` | `36 × 30` | Procedural temple (`~18m`) |
| Khajrana Ganesh Temple | `khajrana_temple` | `(130, -130)` | `34 × 30` | Procedural temple (`~16m`) |
| City Mall | `city_mall` | `(40, -130)` | `40 × 30` | Procedural boxy mall (`~18m`) |
| Pipliyapala Lake Park | `pipliyapala_lake` | `(-60, 130)` | `60 × 40` | Lake park water zone & trim |

- **NPCs / Pickups:** `indore_chef` (`60, 22.8`), `sarafa_halwai` (`-95, 27.6`), `note_indore_1 (-64, -22)`, `note_indore_2 (96, 28)`, `indore_chest_1 (-40, -12)`, `indore_chest_2 (70, -8)`, `photo_indore (-40, 11, indore_sitar)`.
- **Verified issues / notes:** All **36** declarative trees in `indore.js` are dropped (`0` hardcoded `createTree()` calls inside Indore's block). `0` static `PointLight`s in Indore's builder block despite night-mode Sarafa Bazaar. `waterZones` are not enforced by `GameEngine.js`.

---

# Part 3 of 5 — Section 3C–3E: KHANDWA, JALANDHAR & EASTWOOD VILLAGE

## 3C. Khandwa (`townRadius = 150`, 36 declarative trees dropped, 13 box + 0 cyl colliders)

### Roads (`src/config/cities/khandwa.js`)
| Name | Orientation / Axis | Center | Width | Range |
| --- | --- | --- | ---: | --- |
| Bombay Bazaar Road | East–West | `z = 0` | `10 m` | `-94..94` |
| Ghanta Ghar Road | North–South | `x = 0` | `10 m` | `-94..94` |
| Central Roundabout | Circle | `(0, 0)` | `r = 16 m` | — |

### Water Zones
- 4 Kunds: `suraj_kund_water (105, 0)`, `padam_kund_water (-105, 0)`, `bhima_kund_water (0, 105)`, `rameshwar_kund_water (0, -105)` (each `hw=7.8, hd=7.8`).
- `nagchun_water` (`(60, -132)`, `hw=33.5, hd=10.5`).
- Hanuwantiya Reservoir: 3 boxes (`(179,144) 40×49`, `(133,105.5) 10×9`, `(133,158) 10×32`).

### Buildings & Landmarks (`CityBuilder.js:2946–3721`)
| Name | Type | (x, z) | W × D | Notes |
| --- | --- | --- | --- | --- |
| Ghanta Ghar † | `ghanta_ghar` | `(0, 0)` | `10 × 10` | Intentionally centered on crossroads/roundabout (`~22m` high); hourly chime |
| Suraj Kund | `suraj_kund` | `(105, 0)` | `22 × 22` | East kund + diya quest step |
| Padam Kund | `padam_kund` | `(-105, 0)` | `22 × 22` | West kund + diya quest step |
| Bhima Kund | `bhima_kund` | `(0, 105)` | `22 × 22` | South kund + diya quest step |
| Rameshwar Kund | `rameshwar_kund` | `(0, -105)` | `22 × 22` | North kund + diya quest step |
| Dadaji Dhuniwale Darbar | `dadaji_darbar` | `(-75, 75)` | `56 × 46` | Two samadhis + eternal dhuni fire (`~18m`) |
| Tulja Bhavani Temple | `tulja_bhavani` | `(-75, 125)` | `24 × 24` | Red & saffron temple + fair stalls (`~14m`) |
| Gauri Kunj | `gauri_kunj` | `(55, -45)` | `34 × 26` | Kishore Kumar memorial (`~10m`) |
| Ganguly House | `ganguly_house` | `(100, -45)` | `22 × 18` | Ancestral home (`~8m`) |
| Bombay Bazaar South | `bombay_bazaar_south` | `(50, 16)` | `60 × 12` | Shopfronts + Lala Ji Jalebi Bhandar (`~7m`); bench omits `facingX/facingZ/yaw/groundY` (`NaN` bug!) |
| Bombay Bazaar North | `bombay_bazaar_north` | `(50, -16)` | `60 × 12` | Cloth & brass shops (`~7m`) |
| Collectorate | `collectorate` | `(65, 65)` | `44 × 24` | Colonial arches & red roof (`~12m`) |
| Khandwa Junction | `khandwa_junction` | `(-70, -55)` | `60 × 22` | Train arrival/departure station (`~9m`) |
| Vitthal Mandir | `vitthal_mandir` | `(-35, 35)` | `16 × 16` | Dark teak/sheesham temple (`~11m`) |
| Nagchun Dam Lake | `nagchun_dam` | `(60, -125)` | `70 × 36` | Dam wall, reservoir & picnic lawn |
| Hanuwantiya Jetty | `hanuwantiya_jetty` | `(125, 120)` | `26 × 20` | Boat bay, cupcakes & wooded island (`BOAT_RIDE`) |

- **NPCs / Pickups:** `lala_ji` (`50, 7.8`), `note_khandwa_1 (55, -30)`, **`note_khandwa_2 (112, 120)` (OUT OF BOUNDS: `r = 164.1 > townRadius 150`)**, `khandwa_chest_1 (88, -10)`, `khandwa_chest_2 (40, 84)`, `photo_khandwa (55, -28, khandwa_bells)`.
- **Verified issues / notes:** All **36** declarative trees dropped (only `1` `createTree()` call in Khandwa builder). `khandwa_lala_bench` triggers the `NaN` bench-sit bug (`CityBuilder.js:3463`).

---

## 3D. Jalandhar (`townRadius = 200`, 35 declarative trees dropped, 14 box + 0 cyl colliders)

### Roads (`src/config/cities/jalandhar.js`)
| Name | Orientation / Axis | Center | Width | Range |
| --- | --- | --- | ---: | --- |
| GT Road → Eastwood Village | East–West | `z = 0` | `14 m` | full width (`-200..200`), Eastwood gate at `(188, 0)` |
| Cross Road | North–South | `x = 0` | `10 m` | full length (`-200..200`) |

### Water Zones
- `jal_devi_talab_water` (`(-70, -80)`, `hw=26.5, hd=26.5`)
- `jal_sodal_tank` (`(-140, -72)`, `hw=6.2, hd=3.8`)
- `jal_wonderland_wave` (`(-102, 147)`, `hw=13.5, hd=8.5`)

### Buildings & Landmarks (`CityBuilder.js:4024–4696`)
| Name | Type | (x, z) | W × D | Notes |
| --- | --- | --- | --- | --- |
| Devi Talab Tank | `devi_talab_tank` | `(-70, -80)` | `70 × 70` | Broad walkway + seated Shiva fountain |
| Devi Talab Mandir | `devi_talab` | `(-70, -135)` | `34 × 30` | Gold top + cave-shrine path (`~24m`) |
| Imam Nasir & Jama Masjid | `imam_nasir` | `(-55, 50)` | `34 × 30` | White mausoleum, 4 spires (`~18m`) |
| Old Shiv Mandir | `old_shiv_mandir` | `(-100, 50)` | `18 × 18` | Temple w/ arched gate (`~13m`) |
| Gur Mandi Bazaar | `gur_mandi` | `(-70, 22)` | `70 × 14` | Jaggery sacks & spice shops (`~7m`) |
| Sodal Mandir | `sodal_mandir` | `(-140, -80)` | `24 × 24` | Shrine, tank & fair banners (`~12m`) |
| Talhan Gurudwara | `talhan_gurudwara` | `(70, -50)` | `28 × 26` | White dome + toy aeroplane shelves (`~14m`) |
| Model Town Market | `model_town` | `(45, 20)` | `60 × 14` | Cafés & lassi bench (`~8m`); bench omits `facingX/facingZ/yaw/groundY` (`NaN` bug!) |
| Sports Goods Market | `sports_market` | `(120, 20)` | `60 × 14` | Cricket bats, balls & hockey sticks (`~7m`) |
| St. Mary's Cathedral | `st_marys` | `(45, 50)` | `22 × 34` | Cross, pointed windows & garden (`~20m`) |
| Nikku Park | `nikku_park` | `(110, 55)` | `50 × 40` | Rideable merry-go-round, swings, slides & fountain (`~6m`) |
| Jalandhar City Station | `jalandhar_junction` | `(-150, 30)` | `60 × 22` | Arrival/departure station (`~9m`) |
| Wonderland Park | `wonderland` | `(-120, 135)` | `80 × 60` | Coaster, wave pool, haunted house (`~20m`) |
| Jang-e-Azadi Memorial | `jang_azadi` | `(-150, -155)` | `60 × 60` | Petal domes + `45m` Minar |
| Science City | `science_city` | `(125, -130)` | `80 × 60` | Space theatre dome + dinosaurs (`~18m`) |
| Desh Bhagat Yadgar Hall | `desh_bhagat` | `(60, 135)` | `36 × 24` | Memorial hall w/ front stair (`~11m`) |

- **NPCs / Pickups:** `haveli_host` (`45, 11.4`), `note_jal_1 (-150, -120)`, `note_jal_2 (168, 9)`, **`jal_chest_1 (-70, -40)` & `photo_jalandhar (-70, -40, jalandhar_dhol)` (STACKED `d = 0.00 m`)**, `jal_chest_2 (148, 10)`.
- **Verified issues / notes:** All **35** declarative trees dropped (`0` `createTree()` calls). `0` static `PointLight`s in Jalandhar builder. `jalandhar_lassi_bench` triggers the `NaN` bench-sit bug (`CityBuilder.js:4339`).

---

## 3E. Eastwood Village (`townRadius = 140`, 25 declarative trees dropped, 6 box + 0 cyl colliders)

### Roads (`src/config/cities/eastwood.js`)
| Name | Orientation / Axis | Center | Width | Range |
| --- | --- | --- | ---: | --- |
| Jalandhar–Phagwara Highway | East–West | `z = 100` | `16 m` | full width (`-140..140`) |
| Eastwood High Street | North–South | `x = 0` | `18 m` | `z = 70` to `z = -60` |

### Water Zones
- `ew_plaza_fountain` (`cyl`, center `(0, -10)`, `r = 4.5`)

### Buildings & Landmarks (`CityBuilder.js:4932–5586`)
| Name | Type | (x, z) | W × D | Notes |
| --- | --- | --- | --- | --- |
| Entrance Arch | `eastwood_arch` | `(0, 75)` | `26 × 4` | Procedural arch (`~10m` high) at south head of High Street |
| Parking | `eastwood_parking` | `(-70, 70)` | `80 × 30` | Car lot (`z = 55..85`) — **`7 m` gap north of Highway edge (`z = 92`)** |
| West Shop Row | `eastwood_west_shops` | `(-22, 0)` | `16 × 110` | Procedural row (`~10m` high); garbled 3-arg `getPaintedSignTex` bug; `ew_west_bench` `NaN` bug |
| East Shop Row | `eastwood_east_shops` | `(22, 0)` | `16 × 110` | Procedural row (`~10m` high); garbled 3-arg `getPaintedSignTex` bug; `ew_east_bench` `NaN` bug |
| Plaza Fountain † | `plaza_fountain` | `(0, -10)` | `10 × 10` | Intentionally centered on High Street (`~4m`); `ew_fountain_bench_*` `NaN` bug |
| Food Court | `eastwood_food_court` | `(60, -30)` | `40 × 30` | Procedural stalls (`~8m`); garbled 3-arg `getPaintedSignTex` bug |
| Cinema | `eastwood_cinema` | `(65, 25)` | `44 × 36` | Animated marquee & posters (`~14m`) |
| Play Zone & Toy Train | `play_zone` | `(-70, 0)` | `60 × 50` | Rideable toy train loop (`~6m`); `'TOY TRAIN'` sign has 3-arg bug |
| Celebration Lawn | `celebration_lawn` | `(0, -100)` | `90 × 50` | Birthday finale stage & starry gazebo (`~4m` base) |
| Rangla Punjab Haveli | `rangla_punjab` | `(95, -90)` | `70 × 60` | Animated heritage village & mustard fields (`~9m`) |

- **NPCs / Pickups:** `greko_barista` (Barista Maya, `-11.4, 18`), `bakery_chef` (Chef Aarav, `11.4, -14`), `coffeebean_barista` (Barista Kabir, `44.5, -24`), `note_east_1 (6.2, -32)`, `note_east_2 (-42, 0)`, `photo_eastwood (0, -56, eastwood_box)`, **`0` treasure chests**.
- **Verified issues / notes:** All **25** declarative trees dropped (and `eastwood.js` uses `{ kind, s }` instead of `{ species, scale }`). Only `6` `addBoxCollider` calls cover the whole town (Parking, Arch piers, Shop rows, Food Court stalls, Cinema — leaving Play Zone, Celebration Lawn, Plaza Fountain, and Rangla Punjab largely uncollided).

---

# Part 4 of 5 — Sections 4 & 5: PROBLEMS & MODELS

## 4. PROBLEMS (Code-Verified Bounding-Box & Collision Check)

### Landmark-vs-Landmark & Landmark-vs-Road AABB Check (All 5 Cities)
Executed directly in Node against `CITY_META_BY_ID` + `STORY_CONFIG.cities`:
- **Betma:** `0` landmark-landmark overlaps, `0` unintended on-road placements.
- **Indore:** `0` landmark-landmark overlaps, `0` unintended on-road placements.
- **Khandwa:** `0` landmark-landmark overlaps. `Ghanta Ghar` (`(0,0), 10×10`) overlaps `Bombay Bazaar Road` (`10×10 m`) and `Ghanta Ghar Road` (`10×10 m`) — **intentional** central roundabout (`roundaboutRadius: 16`).
- **Jalandhar:** `0` landmark-landmark overlaps, `0` unintended on-road placements.
- **Eastwood Village:** `0` landmark-landmark overlaps. `Plaza Fountain` (`(0,-10), 10×10`) overlaps `Eastwood High Street` (`10×10 m`) — **intentional** centerpiece fountain on `18 m` High Street.

### Unreachable, Stacked & Disconnected Places
1. **Unreachable pickup:** `note_khandwa_2` at `(112, 120)` has radial distance **`r = 164.1 > townRadius (150)`**.
2. **Identically stacked pickups:** `jal_chest_1` at `(-70, -40)` and `photo_jalandhar` at `(-70, -40)` have separation **`0.00 m`**.
3. **Disconnected Eastwood Parking:** `eastwood_parking` (`(-70, 70)`, `80×30`) ends at `z = 85`, while `highway` (`z = 100`, `width = 16`) begins at `z = 92` — leaving a **`7 m` grass gap**.
4. **Bench-sit `NaN` trap (Khandwa, Jalandhar, Eastwood):** `khandwa_lala_bench`, `jalandhar_lassi_bench`, `ew_west_bench`, `ew_east_bench`, and `ew_fountain_bench_*` omit `facingX`, `facingZ`, `yaw`, and `groundY`, causing `_startBenchEat` / `finishBenchEat` (`GameEngine.js:2436–2498`) to assign **`NaN`** to `player.x`, `player.z`, and `player.y`.

### Missing / Ignored Colliders & Why Vehicles Pass Through Things
- **`waterColliders` are never consumed by `GameEngine.js`:** `CityBuilder.js` collects and returns `waterColliders` on every city (`CityBuilder.js:251–252, 693–5808`), **but `GameEngine.js` has zero references to `waterColliders` or `waterZones`**, letting the player walk freely across rivers, lakes, kunds, tanks, and fountains.
- **Vehicles bypass the collider system entirely:** `BusSystem.js`, `TrainSystem.js`, and `LivingWorld.js` traffic have **zero** references to `colliders`, `checkCollision`, or `waterColliders` — they follow scripted paths/rails with no physical obstruction check against NPCs, player, or props.
- **Sparse static collider coverage:** `CityBuilder.js` registers only `14/3` (Betma), `20/1` (Indore), `13/0` (Khandwa), `14/0` (Jalandhar), and **`6/0` (Eastwood)** `addBoxCollider` / `addCylCollider` calls across entire towns.

---

## 5. MODELS (Construction, Animation, Collision & Quality Inventory)

All active 3D assets are **100% procedural Three.js primitives** (`src/scenes/Characters.js`, `BusSystem.js`, `TrainSystem.js`, `LivingWorld.js`, `TownshipKit.js`, `FinaleScene.js`, `CityBuilder.js`).

| Category / Model | Source File | Static Mesh / Mat Count | How It Is Built | Animation | Collision |
| --- | --- | --- | --- | --- | --- |
| Jeetu (player) | `Characters.js:805` | Shared within `252` meshes / `154` mats | Primitives (jacket, scarf, hair/ponytail, articulated limbs, dish hand pose) | Walk/run/jump/dash/wave/sit/eat | Player capsule vs `cityEntities.colliders` (no `waterColliders`) |
| Jeetu the Cow | `Characters.js:1471` | Shared within file | Primitives + Canvas2D `cowHide()` texture + headband swatch | Follow/trotting/whistle/stampede | Scripted follow; no solid vehicle collision |
| Jaiuu | `Characters.js:1715` | Shared within file | Procedural bipedal rig | Finale hug/excuse/cake sequence | Cutscene-controlled |
| NPCs & villagers | `Characters.js:1836`, `LivingWorld.js:321` | `LivingWorld`: `78` meshes / `49` mats | Simple procedural silhouettes & limbs | Walk loops along `walkingLines`, idle bob | Tap raycast only; no solid crowd-to-vehicle collision |
| Gift dishes, cupcakes, chests, TNT crate, porcupine | `Characters.js:31, 2054–2175` | Shared within file | Small grouped primitives + `tntFace()` canvas texture | Bob/spin/burst/open | Proximity / dash check |
| AC Express Bus | `BusSystem.js` | `57` meshes / `22` mats, `1` `PointLight` | Box/cylinder coach, windshield, wipers, wing mirrors, interior cockpit, seated Jeetu | Spinning wheels, sliding front door, waving Jeetu arm | **None** (scripted path) |
| BDAY EXP Steam Train | `TrainSystem.js` | `96` meshes / `27` mats, `1` `PointLight` | Boiler, smokebox, tender, passenger coaches, interior, seated Jeetu | Spinning wheels, sliding door, waving Jeetu | **None** (scripted rail path) |
| Ring traffic & hand carts | `LivingWorld.js:86, 175` | Included in `78` meshes | Primitive vehicles/carts | Loop motion along ring path | **None** |
| Birds, pigeons, rain, steam, motes, bunting | `LivingWorld.js:150–652` | `1` `LineSegments` for rain | Small planes/lines/sprites/primitives | Flapping/bobbing/falling/swaying | None |
| Trees | `TownshipKit.js`, `CityBuilder.js:6437` | `11` `InstancedMesh` refs in `TownshipKit` | Trunk cylinder + primitive foliage clusters | Static / subtle wind where animated | Rare/partial (`160` declarative city trees dropped!) |
| Houses, shops, gates, shikharas | `TownshipKit.js`, `CityBuilder.js` | `TownshipKit`: `94` meshes / `5` mats; `CityBuilder`: `109–153` meshes / `49–64` mats per city | Box/cylinder/cone assemblies + Canvas2D signs & textures | Static (except animated marquee/haveli accents) | Partial box colliders (`6–20` per city) |
| Finale stage & cake | `FinaleScene.js` | `18` meshes / `23` mats, `1` `PointLight` | Stage, gazebo, 3-tier cake w/ Canvas2D Ladybug/Cat Noir/split textures | Candles/fireworks/lanterns | Cutscene-controlled |
| Radha-Krishna Shrine | `RadhaKrishnaShrine.js` | `146` meshes / `47` mats, `4` `PointLight`s | Detailed multi-part shrine altar & interior | Aarti/bell/offering animations | Controlled prayer camera state |
| Football pitch | `FootballGround.js` | `19` meshes / `13` mats, `2` `CanvasTexture`s | Ground plane, goals, ball, keeper | Match physics in `FOOTBALL_MATCH` | Ball/goal bounds |

*(Note: Individual subjective `/10` visual ratings are omitted here rather than invented from compacted history; factually, all active models are stylized primitive assemblies with zero external GLBs, zero skinned skeletal rigs, and weak material sharing.)*

---

# Part 5 of 5 — Sections 6, 7 & 8: GAMEPLAY & UI, PERFORMANCE, LIMITS

## 6. GAMEPLAY AND UI

### Mini-Map (`src/ui/HUD.jsx`)
- **Hidden on phones:** `CityMinimap` (`HUD.jsx:227`) has `hidden sm:flex`, so it completely disappears below `640px` width (mobile portrait).
- **Hardcoded artwork, not data-driven:** Roads and water rectangles are hand-typed SVG elements per `city.id` (`HUD.jsx:234+`) instead of reading the actual city road/water definitions, so any layout change drifts out of sync with the minimap.
- **Fast travel:** Clicking landmarks on the minimap only works for landmarks where `lm.visited` is true.
- **Exposed dev button in main HUD:** `HUD.jsx:969–975` renders a `"Test Town"` button (`hidden md:flex`) on desktop that teleports straight into the sandbox `test_town` scene from the main player HUD.

### Travel & Connections (`src/engine/GameEngine.js`, `src/config/storyConfig.js`)
- **All `HUD.jsx` `actions.*` handlers exist in `src/App.tsx`** (0 missing handlers).
- **Betma ↔ Indore (bus), Khandwa → Jalandhar (train), etc.:** Standard ticket-counter flow (`TICKET_COUNTER` modal → `TRAIN_BOARDING` cinematic).
- **Indore → Khandwa (`bus` or `train`):** Interacting with the Indore ticket counter (`GameEngine.js:2063–2066`) opens `indoreTransportModal` (`HUD.jsx:2469–2496`) with two buttons: *Take AC Highway Bus* and *Board BDAY EXP Train*.
  - **Shortcut/placeholder:** `chooseIndoreTransport()` (`GameEngine.js:1912–1915`) calls `travelToCity('khandwa', mode)` directly — it plays a horn sound, shows a `2.1s` travel banner, and **instantly swaps the city**. It skips any boarding or highway/train ride cutscene.
- **Jalandhar → Eastwood Village (`auto_rickshaw`):** Uses the `eastwood_gate` proximity trigger (`GameEngine.js:2223–2225`), calling `travelToCity(..., 'auto_rickshaw')`.
  - **Shortcut/placeholder:** Same instant city swap with a bus horn fallback (`GameEngine.js:1861`) and a `2.1s` banner — no visible auto-rickshaw ride or changing highway scenery.
- **Indore → Jalandhar train cutscene with changing scenery:** **Not implemented.** Story order runs `Betma → Indore → Khandwa → Jalandhar → Eastwood` (`storyConfig.js`), and the map/travel calls load cities instantly rather than playing a dedicated Indore Junction → Jalandhar City Station changing-scenery train cutscene.

### Quests (`src/config/storyConfig.js`, `src/engine/GameEngine.js:3604–3665`)
- **Betma (`quest_betma`):** `betma_langar` (`(-60, -80)`, `r=10.5`) → `betma_plate` (`(-24, -18)`, `r=4.5`, requires `betma_langar`). Works via proximity auto-complete (`GameEngine.js:3642–3661`) rather than an explicit langar-serving interaction.
- **Indore (`quest_indore`):** `autoNightAt: (-95, 40, r=36)` switches `timeMode` to `'night'` (`22:00`) once when approaching Sarafa Bazaar (`GameEngine.js:3605–3616`). Steps: `indore_jalebi` (`-112, 26.5`), `indore_bhutte` (`-95, 26.5`), `indore_dahivada` (`-78, 26.5`). All proximity pickups (`r=4.5`).
- **Khandwa (`quest_khandwa`):** Four diya steps (`diya_suraj` `(92, 0)`, `diya_padam` `(-92, 0)`, `diya_bhima` `(0, 92)`, `diya_rameshwar` `(0, -92)`, each `r=6.5`). Proximity auto-complete increments `diyasReleased` and plays a temple bell.
- **Jalandhar (`quest_jalandhar`):** `jal_plane` (`(86, 10)`, `r=4.8`) → `jal_offer` at Talhan Gurudwara (`(70, -34)`, `r=9.0`, requires `jal_plane`). Proximity auto-complete.
- **Eastwood (`quest_eastwood`):** `ew_train` (`kind: 'ride'`, marked done at `GameEngine.js:2203–2204` when entering the Play Zone `toy_train` ride), plus `ew_lantern_1` (`(0, 38)`), `ew_lantern_2` (`(0, -26)`), `ew_lantern_3` (`(0, -78)`).
- **Completion reward:** Completing all steps in a city awards `+6` cupcakes, plays the birthday melody, and sets a `guideMessage` hint for the next leg (`GameEngine.js:1917–1940`).
- **Guide banner:** `GUIDE_AVATAR_SRC` is shown at intro/quest/all-5-photos triggers (`GameEngine.js:611, 1937, 3631`; `HUD.jsx:2411–2431`). It is **not** a persistent interactive guide NPC walking in the world; it is a dismissible 2D HUD toast banner.
- **Quest/collectible defects:**
  - `note_khandwa_2` at `(112, 120)` is unreachable (`r = 164.1 > townRadius 150`).
  - `photo_jalandhar` (`(-70, -40)`) is stacked on the exact same coordinate as `jal_chest_1` (`(-70, -40)`, distance `0.00 m`).
  - Gift NPCs use `BENCH_EAT` after giving dishes — which triggers the **bench `NaN` bug** detailed below.

### Signs & Text (`src/scenes/CityBuilder.js`)
- **Approach signs (`HUD.jsx:1011–1023`):** Show landmark name + 1 short fact when entering approach range.
- **Eastwood painted signboard bug (`CityBuilder.js:5072, 5270, 5409`):** West/East Shop Row fascia signs, Food Court stall signs, and the `'TOY TRAIN'` hut sign call `this.kit.getPaintedSignTex(title, bgHex, '#fff6e0')` with **3 arguments instead of the expected 5**, causing hex color strings to render as subtitle text on the 3D signboards.

### NPC Dialogue & Special Scenes (`src/ui/HUD.jsx`)
- **Dialogue modal (`HUD.jsx:1507–1550`):** Uses procedural SVG portraits (`NPCPortraitBadge`), `TypewriterText` with pitch-shifted synth blips, line counter, and a Football invite button where applicable.
- **Tapped ambient NPC bubbles (`HUD.jsx:1026–1035`):** 1-line speech bubble showing name, role, and text.
- **Gift card (`HUD.jsx:1553–1601`), Sarovar fish scene (`1685–1763`), Temple prayer (`1766–1833`), Bench eat (`1836–1888`), Football ground (`1891–1922`), Hanuwantiya boat ride (`1925–1950`), Park rides (`1989–2030`), Photo Mode (`2033–2066`), Finale excuses/hug/cake/scrapbook (`2151–2377`):** All UI states are wired.
- **Mobile controls gap:** `Joystick360` is rendered on mobile in `PLAYING`, `FOOTBALL_MATCH`, and `BOAT_RIDE`, while `CityMinimap` is hidden on `<640px`.

### Sound & Music (`src/audio/SoundEngine.js`, 1,414 lines)
- **100% procedural Web Audio synthesis** — zero external audio files (MP3/OGG/WAV).
- **Ambience & music:** Pink-noise rain/city ambience beds, drone layers for Jalandhar/Eastwood, 8-note looped synth tracks per city (soft dhol pulse in Jalandhar), temple music (tanpura + bansuri + manjira + tabla inspired by *"Aarti Kunj Bihari Ki"*), calm-zone hum.
- **SFX inventory:** Temple bell, clock chime, ticket stamp, diya float, dialogue blip, whistle, surface-aware footsteps (`marble`/`grass`/`sand`/`stone`), bird scatter, sip/bite, camera shutter, note rustle, station chime, park laugh, UI click, jump, dash, cow moo/bell, kettle rage, shiver loop, train/bus horns, train chug loop, cupcake, chest open, hurt, bubble pop, blow candle, cake slice, firework, birthday melody.
- **5 hidden memory photo tunes (`SoundEngine.js:1351–1401`):** **Actually implemented as 5 distinct short procedural melodies** (1.5–3s each, zero external audio):
  1. `betma_flute` — sine pentatonic flute
  2. `indore_sitar` — plucked triangle + octave harmonic
  3. `khandwa_bells` — overtone sine bells
  4. `jalandhar_dhol` — bhangra sine drum hits + triangle lead
  5. `eastwood_box` — fallback branch; sparkling sine/triangle music-box arpeggio
- **Memory photo images (`src/config/storyConfig.js:265, 411, 535, 658, 811`):** All 5 floating photos are **placeholder sample images** reusing the scrapbook polaroid imports (`polaroidGolden`, `polaroidSparklers`, `polaroidLanterns`, `polaroidBlossom`, `polaroidCafe`) — no real photos of Jaiuu/friends exist yet.

### Mini-Games (`src/ui/CityMiniGame.jsx`, 386 lines)
- Only **4** 15-second mini-games exist: `chai_pour` (Betma), `sev_toss` (Indore), `jalebi_swirl` (Khandwa), `kite_catch` (Jalandhar). **Eastwood has no mini-game.**
- **`sev_toss` hit-detection bug (`CityMiniGame.jsx:268–272`):** `onClick` is attached to the entire play-area `<div>` rather than the moving plate — clicking anywhere on the empty background awards `+1` score.
- **Unconditional completion reward (`CityMiniGame.jsx:185–192`):** `onComplete({ gameId, score })` fires when the timer hits 0 even if `score === 0`.
- **`kite_catch` touch bug:** Supports keyboard and `onPointerMove`, but has no `onPointerDown` tap-to-move handler.

### Summary of What Does NOT Work or Is Broken
1. **Bench-sit `NaN` corruption (critical):** In Khandwa (`khandwa_lala_bench`, `CityBuilder.js:3463`), Jalandhar (`jalandhar_lassi_bench`, `CityBuilder.js:4339`), and Eastwood (`ew_west_bench`, `ew_east_bench`, `ew_fountain_bench_*`, `CityBuilder.js:5127, 5221`), bench entries omit `facingX`, `facingZ`, `yaw` (they store `rotY` instead), and `groundY` (Eastwood also omits `seatY`). `_startBenchEat` (`GameEngine.js:2436–2466`) computes `bench.x + bench.facingX * seatDist` → **`NaN`**, `bench.yaw + 0.58` → **`NaN`**, and `finishBenchEat` (`GameEngine.js:2495–2498`) writes **`NaN`** into `player.x`, `player.z`, and `player.y`.
2. **160 city trees silently dropped:** `storyConfig.js:907–915` omits `meta.trees`, and `eastwood.js` uses `{ kind, s }` instead of `{ species, scale }`.
3. **Eastwood signboard text garbled:** 3-arg call to 5-arg `getPaintedSignTex()` prints hex codes as subtitles (`CityBuilder.js:5072, 5270, 5409`).
4. **`waterColliders` ignored** by `GameEngine.js`, so players can walk into water bodies.
5. **Unreachable & overlapping pickups:** `note_khandwa_2` outside `townRadius`; `photo_jalandhar` stacked `0.00 m` on `jal_chest_1`.
6. **Minimap invisible on phones** (`hidden sm:flex`) and uses hardcoded per-city SVGs.
7. **`sev_toss` broken click target** + **zero-score mini-game rewards** + **missing Eastwood mini-game**.
8. **Instant travel swaps instead of cutscenes** for Indore→Khandwa (`bus`/`train`) and Jalandhar→Eastwood (`auto_rickshaw`); no dedicated Indore→Jalandhar changing-scenery train ride.
9. **GPU memory leak on city switches / `dispose()`:** `CityBuilder.js` has zero `.geometry.dispose()` / `.material.dispose()` calls, and `GameEngine.js:4812–4830` does not dispose city scene geometries, materials, or city canvas textures.
10. **Placeholder photos & debug UI:** 5 memory photos reuse generic sample polaroids; `"Test Town"` button is exposed in the desktop HUD.
11. **Dead legacy codebase bloat:** Unused `src/game/`, `src/data/`, 15/16 of `src/components/`, `src/types/game.ts`, `src/utils/*.ts`, `.backup_pre_ph_replace/`, 17 MB `public/assets/maps/`, and outdated `metadata.json` name.

---

## 7. PERFORMANCE

### Measured Static Source Metrics (NOT live runtime counts — loops multiply these at runtime)
- **Monolithic builder:** `src/scenes/CityBuilder.js` is **10,101 lines / 455,865 bytes**.
- **Per-city source occurrences in `CityBuilder.js`:**

| City | `new Mesh` | `PointLight` | `signBoard` | `createShop` | `createHouse` | `createTree` | `new Mat` | `shadowify` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Betma | 109 | 1 | 8 | 2 | 0 | 2 | 49 | 14 |
| Indore | 145 | 0 | 16 | 0 | 0 | 0 | 50 | 17 |
| Khandwa | 153 | 2 | 9 | 0 | 0 | 1 | 56 | 13 |
| Jalandhar | 128 | 0 | 8 | 0 | 0 | 0 | 56 | 17 |
| Eastwood | 131 | 6 | 5 | 0 | 0 | 0 | 64 | 9 |

- **Other active files (static occurrences):**
  - `TownshipKit.js`: `new Mesh` 94, `new Mat` 5, `InstancedMesh` 11, `PointLight` 1, `CanvasTexture` 5
  - `LivingWorld.js`: `new Mesh` 78, `new Mat` 49, `PointLight` 0, `LineSegments` 1
  - `Characters.js`: `new Mesh` 252, `new Mat` 154
  - `BusSystem.js`: `new Mesh` 57, `new Mat` 22, `PointLight` 1
  - `TrainSystem.js`: `new Mesh` 96, `new Mat` 27, `PointLight` 1
  - `FinaleScene.js`: `new Mesh` 18, `new Mat` 23, `PointLight` 1
  - `FootballGround.js`: `new Mesh` 19, `new Mat` 13, `CanvasTexture` 2
  - `RadhaKrishnaShrine.js`: `new Mesh` 146, `new Mat` 47, `PointLight` 4
- **Total `CityBuilder.js` lights & textures (static calls):** `19` `new THREE.PointLight`, `0` `SpotLight`, `42` combined canvas/light helper calls, `2` direct `new THREE.CanvasTexture` (plus textures created inside `TownshipKit`/`ProceduralTextures`).
- **Instancing usage:** Only `TownshipKit.js` (`11` matches) and `CityBuilder.js` (`1` match) use `InstancedMesh`. `GameEngine.js`, `LivingWorld.js`, `Characters.js`, `BusSystem.js`, `TrainSystem.js`, `FinaleScene.js`, `FootballGround.js`, `Map3DScene.js`, `RadhaKrishnaShrine.js`, and `FootstepGuide.js` use **`0`**.

### Structural Performance & Rendering Bottlenecks
- **Shadow config:** `PCFSoftShadowMap`, `antialias: true`, `ACESFilmicToneMapping` (`exposure = 1.02`), `pixelRatio` clamped to `1` on one branch and `Math.min(devicePixelRatio, 2)` on desktop (`GameEngine.js:274–288`). Each city uses a **fixed `2048×2048` directional shadow frustum** (`±56` to `±95`, `far` up to `360`), which wastes shadow resolution in wide cities and still costs full shadow passes on mobile.
- **High material & mesh fragmentation:** `49–64` `new Mesh*Material` calls per city block plus `154` in `Characters.js` (weak material sharing/batching), pushing WebGL state switches and draw calls up.
- **Light count:** `19` `PointLight` declarations in `CityBuilder.js` (6 directly in Eastwood's section alone plus kit/vehicle lights) multiply per-pixel shading cost on mobile GPUs.
- **Memory leak on travel:** Zero geometry/material/texture disposal in `CityBuilder.js` or city reload paths.
- **Dead files in repo:** Unused `public/assets/maps/` (17 MB) and legacy `src/` folders bloat the project footprint (even if Vite tree-shakes most JS).

### Runtime Measurements (Unmeasured)
- **Live object count:** **not measured** (no headless GPU browser profiler available in this audit environment).
- **Live triangle count:** **not measured**.
- **Live WebGL draw calls:** **not measured**.
- **Frame rate (desktop or phone):** **not measured**.

---

## 8. LIMITS

### What Can Realistically Be Improved Inside This Stack (Three.js + React + Vite)
- **Geometry, architecture & bug fixes:** Fixing the bench `NaN` crash, dropped 160 trees, Eastwood signboard argument bug, `waterColliders`, unreachable/stacked pickups, `sev_toss` hit detection, minimap mobile visibility, city disposal leaks, and splitting `CityBuilder.js` (10,101 lines) into modular per-city files.
- **Significant visual uplift with procedural techniques:** Better architectural proportions, merged static geometries (`BufferGeometryUtils.mergeGeometries`), shared material palettes, `InstancedMesh` for trees/lamps/props/crowds, higher-detail procedural Canvas2D normal/roughness/albedo maps, proper baked or dynamic lighting balance, contact/blob shadows under vehicles/NPCs, and selective post-processing (e.g., subtle bloom on lights/diyas if performance allows).
- **Real gameplay polish:** Adding proper animated travel transitions (Indore bus/train choice, Indore→Jalandhar train scenery loop, Jalandhar→Eastwood auto-rickshaw ride), interactive langar/diya/aeroplane animations instead of instant proximity completion, an Eastwood mini-game, and mobile-responsive minimap driven directly from city data.
- **External asset pipeline:** Because Vite serves `public/` and Three.js supports `GLTFLoader` + `HDRLoader`/`EXRLoader`, this project **can** load real GLB/GLTF models, PBR texture sets, and HDRIs (from `public/` or CORS-enabled URLs) once those loaders are wired in. (`public/assets/quaternius/medieval_village/manifest.json` currently has `"models": []`, so actual `.glb` files still need to be added.)

### What Cannot Be Achieved Without External Assets or Different Scope
- **Photorealism from pure Three.js primitives:** Box/cylinder/lathe procedural meshes and Canvas2D noise textures hit a stylized/low-poly ceiling. Convincing realistic Indian temples, havelis, vehicles, cloth folds, foliage canopies, and expressive human faces/hands cannot be synthesized cleanly from inline JS primitives alone.
- **Realistic character animation:** Procedural limb pivoting cannot match rigged/skinned skeletal animation (`FBX`/`GLB` with idle, walk, sit, eat, wave, ride clips).
- **Real photography & authentic audio:** The code cannot fabricate real photos of Jaiuu and friends, nor realistic sitar/dhol/bansuri/city-ambience recordings using oscillator synthesis alone.
- **Guaranteed 60 FPS on arbitrary phones without profiling:** Adding realistic PBR textures, dense crowds, many `PointLight`s, and `2048×2048` shadows will quickly stall low/mid-tier mobile GPUs. Real frame-rate budgets must be measured on an actual phone.
- **Live multi-device sync / backend:** Currently `localStorage`-only; cloud saves or sharing user-uploaded photos across devices would require a backend/database integration.

### What Is Needed From You Before the Next Improvement Pass
1. **Real visual target:** Choose one clear direction — *stylized diorama (fast, cohesive, low-poly)* vs *GLB/PBR semi-realistic* (requires supplying assets and trimming draw calls/lights).
2. **External assets (if upgrading realism):**
   - Optimized `.glb` models (compressed with Draco/Meshopt, reasonable polycount) for vehicles (bus, train, auto-rickshaw), key trees/foliage, shops, and/or rigged characters.
   - Seamless PBR texture sets (albedo + roughness + normal, `512–1024px`) for sandstone, plaster, asphalt, marble, wood, and grass.
   - One or two lightweight `.hdr` environment maps for realistic day/dusk/night reflections.
3. **Personal content:** The 5 real photos of Jaiuu & friends (and optional guide avatar / real audio tracks in `.mp3`/`.ogg`, noting bundle size).
4. **Target device & performance data:** A screenshot or short recording from your actual phone showing approximate FPS/stutter (and which city lags most), plus confirmation of which features to prioritize first: **bug fixes & collision**, **travel cutscenes**, **Eastwood/visual detail**, or **mobile optimization**.
5. **Cleanup approval:** Confirmation on whether to remove the unused legacy files (`src/game/`, `src/data/`, unused `src/components/`, `.backup_pre_ph_replace/`, 17 MB `public/assets/maps/`) and the exposed `"Test Town"` HUD button.
