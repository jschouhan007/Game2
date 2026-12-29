# Jeetu’s Birthday Mystery — Game Design & Production Brief

## Purpose of this document

This is the design and implementation brief for changing the concept of the **existing game in `D:\All Projects\game2`** into a personal 3D birthday detective adventure for Jeetu. The current game and its existing models are the starting point—not disposable clutter. Inspect, preserve, reuse, and improve existing work wherever it can serve the new concept.

The finished game must be a **highly realistic, detailed 3D experience**. Do not treat a quick blockout made of plain cubes as the finished game. Every visible area and object should receive deliberate attention: architectural finishes, believable scale, materials, wear, lighting, props, vegetation, character proportions, face and clothing details, animation, sound, and scene composition. Detail should be concentrated where players can see and interact with it, and optimized so the game remains playable on a computer with **8 GB RAM**.

---

## 1. High concept

**Working title:** *The Birthday Case: Jeetu’s Last Clue*

**Genre:** Third-person 3D detective adventure / personal birthday story.

**Player character:** Jeetu, the birthday girl.

**Key supporting character:** Jaiuu, Jeetu’s best friend and the person preparing the surprise.

**Length target:** Approximately 20–30 minutes for the complete story, with an optional relaxed exploration mode after the reveal.

**Tone:** Immersive and grounded, suspenseful without becoming horror, with one deliberately absurd and affectionate cow encounter. End on warmth, friendship, and a birthday celebration.

**Core hook:** Jeetu arrives at a beautiful hotel venue on a rainy evening. Jaiuu is missing, the cake has vanished, and the party appears to be going wrong. She follows a chain of clues through the hotel, kitchen, service areas, garden, and street. The apparent mystery turns out to be a series of hurried cover-ups and delivery mix-ups caused by Jaiuu trying to protect her birthday surprise.

### Design pillars

1. **Real, tactile 3D place:** A compact, continuous venue that feels constructed, used, and lived in—not a collection of empty game rooms.
2. **Detective play with readable clues:** The player observes, compares accounts, follows physical traces, and uses a simple case notebook.
3. **Personal comedy inside suspense:** The named-cow encounter is surprising but brief, sincere, and connected to the investigation.
4. **A genuine emotional payoff:** Jaiuu hugs Jeetu, wishes her happy birthday, and shares the first cake-cutting moment with her.
5. **Quality through focused detail:** Finish a small level exceptionally well before expanding the world.

---

## 2. Required realism and presentation bar

The project should be designed to look **highly realistic in 3D**, within the limits of the selected engine and the 8 GB RAM target. Use the existing game’s engine and pipeline if it can deliver this well; do not switch technology just for convenience. If the current engine cannot support the quality bar, explain the migration path and preserve/export existing content first.

### Minute detailing requirements

Every major environment should have layered, believable detail rather than a single flat wall and floor:

- Correct architectural scale and believable circulation: doors, stairs, corridors, ceiling heights, service routes, and room transitions.
- Finished wall construction: baseboards, cornices, trim, paneling, corner guards, door casings, signage, fixtures, surface variation, and selected wear.
- Finished floors: material changes at thresholds, rugs/runners, tile joints or wood-plank direction, scuffs, dirt at high-traffic points, wet footprints near the entrance, and puddles outside where appropriate.
- Windows with frames, mullions, curtains/blinds, plausible reflections, and contextual interior/exterior lighting.
- Furniture with correct proportions, legs, joints, hardware, upholstery seams, cushions, and small props. Avoid furniture that appears to float or intersect other objects.
- Small set dressing: reception guest book and pen, bell, lamps, luggage, kitchen tools and dishes, service cart, cleaning items, greenhouse pots, garden beds, party decoration hardware, cake plates, candles, and napkins.
- Street dressing: curbs, road markings, crosswalk, drainage, pavement joints, signs, streetlights, bins, benches, tree pits, parked traffic if appropriate, and believable storefronts.
- Material distinction: painted plaster, brick/stone, aged wood, brushed metal, glass, ceramic, fabric, wet asphalt, foliage, and skin/clothing should not all read as the same smooth surface.
- Subtle wear where it makes sense; do not apply uniform dirt everywhere.

### Lighting and camera

- Use a coherent rainy-evening-to-warm-party lighting arc: cool ambient exterior and service areas; warmer practical lamps and party lights; the rooftop reveal becomes noticeably warmer and brighter.
- Use baked/static lighting or inexpensive alternatives for most fixtures on the 8 GB target. Reserve dynamic shadows for a few important lights and characters.
- Use exposure and color grading consistently so rooms feel like one world.
- Avoid excessive bloom, fog, motion blur, screen-space reflections, or many overlapping real-time lights.
- Third-person camera should frame Jeetu comfortably, avoid clipping through walls, support inspection close-ups, and work well indoors and outdoors.
- Establish a strong view of the hotel from the street and a memorable reveal composition on the rooftop.

### Character and animal realism

- Jeetu and Jaiuu need full-body, rigged characters with readable silhouettes, believable proportions, detailed clothes, hair, shoes, hands, and faces.
- NPCs need distinct work-appropriate silhouettes and outfits (for example chef, receptionist, or venue worker), not duplicate recolors without role details.
- Use natural idle, walk, jog, turn, look-at, talk, gesture, and interaction animations. Avoid characters sliding, snapping, or remaining in a stiff T-pose.
- The cow should use a real, detailed animal model with believable proportions, coat markings, muzzle, ears, horns if appropriate, hooves, eyes, and a name tag. Its grazing/chewing idle should be subtle. The spoken moment is the intentional surreal joke; keep the cow’s appearance and movement grounded.
- The final hug must use a staged, timed animation or carefully authored pose sequence with contact and facing corrected. Avoid two characters intersecting or hovering.

---

## 3. Story and game progression

### Prologue — Rainy arrival

Jeetu reaches the hotel/estate on a rainy evening. Show the outside street, wet pavement, warm lobby windows, signs, and the route into reception. Establish normal environmental sound before adding mystery cues.

At reception, Jaiuu is unexpectedly absent. The venue staff say a cake was delivered, but it is no longer where expected. Jeetu finds Jaiuu’s phone or a note:

> “Don’t go upstairs yet. Find the cake first.”

The player receives the case notebook and learns the inspect/interact controls.

**Gameplay:** Observe reception, inspect a changed delivery time, and note a suspicious detail. Teach the player through the environment, not a long tutorial wall of text.

### Chapter 1 — Kitchen contradiction

Jeetu questions the chef and checks the kitchen. The chef says the cake never came through, but evidence conflicts with this: a frosting smear, a moved tray, a broken seal, or a fridge/alarm log. A service cart has recently moved.

Jaiuu’s note points toward the timeline rather than directly naming a culprit.

**Gameplay:** Inspect two or three related items, listen to a short NPC account, and compare it with the notebook timeline. The outcome should point toward the service corridor.

### Chapter 2 — Service corridor and missing time

The corridor is narrower and cooler than the lobby. Add pipes, utility cabinets, staff signs, service lights, a lift, and believable storage. A gap in a camera recording and a lift/maintenance account do not match. Add distant party-preparation sounds to build tension.

Jeetu finds a reassuring message from Jaiuu:

> “I’m okay. I’m behind schedule. Don’t let them send you home.”

**Gameplay:** Follow trolley marks or a clue trail to the loading/service exit and garden.

### Chapter 3 — Garden and “the other Jeetu”

The rain has eased. The garden has wet paving, planted borders, greenhouse glass, droplets, soft wind, and distant city ambience. Jeetu finds a cow grazing.

Suggested exchange:

> **Cow:** “Are you Jeetu?”  
> **Jeetu:** “How do you know my name?”  
> **Cow:** “Jaiuu named me Jeetu.”  
> **Jeetu:** “He named a cow after me?”  
> **Cow:** “He said you were his best friend. Then he gave me an apple.”

Jeetu is mock-furious and hurries toward the venue, calling:

> “Jaiuu! You and I are going to discuss your naming decisions!”

The cow can add one useful lead: Jaiuu passed carrying a small silver key, or went toward the upper/private area.

**Gameplay:** Approach and interact once. This is a brief, surprising comedy beat, not a shift to a cartoon visual style.

### Chapter 4 — Prep room and clue resolution

The key opens a backstage/event-prep room containing decorations, a notebook, a rough timeline, and evidence of Jaiuu’s attempted surprise preparations. The cake was moved during an alarm, the trolley was rerouted, and the apparent cover-ups were efforts to keep Jeetu from discovering the party.

The mystery resolves before the birthday reveal, but Jeetu still chooses to find Jaiuu and confront him about the cow.

### Finale — Rooftop birthday reveal

Jeetu follows the final clue to the rooftop conservatory. Reveal a decorated table, cake, warm string/practical lights, flowers, city view, and hidden friends. Jaiuu is waiting.

Suggested exchange:

> **Jaiuu:** “You found me. And the cake. I’m sorry I turned your birthday into a detective case.”  
> **Jeetu:** “You’re lucky I solved it before dessert—and we still need to talk about that cow.”  
> **Jaiuu:** “Happy birthday, Jeetu. I’m really glad I get to celebrate with you.”

**Mandatory ending beats:** Jaiuu warmly hugs Jeetu; the friends reveal themselves; Jeetu cuts the first slice; Jaiuu stays beside her; end on a personal birthday card/message or a quiet shared-cake moment. The ending must not stop abruptly after dialogue.

---

## 4. World layout and level flow

Build one compact, navigable place with clear sightlines and realistic transitions. Example layout:

```text
 [Rooftop conservatory / final party]
                  |
         [Event-prep room]
                  |
         [Upper landing / stairs]
                  |
 [Garden + grazing cow] — [Greenhouse]
          |                    |
   [Loading / service exit] — [Service corridor] — [Kitchen]
                  \             /
                 [Hotel lobby]
                     |
              [Hotel front door]
                     |
      [Detailed street / sidewalks / facades]
```

The street is an exterior establishing and exploration area connected directly to the lobby entrance. It should have believable building fronts on both sides of a modest street, but should not become a massive open world. The rooftop is the visual reward and should receive the highest polish.

### Blockout-to-finish rule

Blockouts are allowed only as an early production stage. Before declaring an area finished, replace or dress every visible blockout surface with intentional geometry/materials, finish its transitions, check object intersections, and review it from player camera height in the actual game.

---

## 5. Gameplay systems

### Player movement and camera

- Third-person character controller with walk, jog, stop/start, turn, and collision.
- Camera collision and sensible indoor/outdoor framing; no camera-through-wall views.
- Context-aware interaction prompt and consistent interact key/button.
- Optional controller support if the current engine/project makes it practical.

### Investigation

- Inspect clue, talk to NPC, add evidence to notebook, and update the timeline/objective.
- The notebook records evidence, statements, people, and open questions in plain language.
- Clue interaction distance and prompts must be reliable and readable.
- Environmental guidance should come from composition, lighting, sound, and props; avoid excessive glowing markers.
- Dialogue choices may be light and friendly. Wrong early assumptions should lead to a correction or extra clue, not a hard fail.
- Do not add combat, lethal stakes, or horror mechanics; suspense comes from uncertainty and missing information.

### Scene/interaction beats

- Receipt inspection at reception.
- Kitchen evidence and chef dialogue.
- Trolley/footprint trail through service areas.
- Cow conversation and humorous anger reaction.
- Silver key and prep-room discovery.
- Final Jaiuu dialogue, hug, guest reveal, and cake cut.

---

## 6. Asset and model reuse policy

The project already has files in its root, including **`safe.glb`** (approximately 403 KB; valid glTF 2.0 with 269 nodes/meshes and 15 materials). The next agent must inspect this model in the current engine and determine what it contains before deciding whether to reuse, improve, retexture, optimize, or replace it. **Do not delete or overwrite it simply because its filename is unclear.** Preserve the original and make a backup before any conversion or destructive edit.

Also inspect the existing game’s models, scenes, scripts, materials, animations, and dependencies. Reuse good work where it fits Jeetu’s story. Improve existing assets where that is safer and faster than replacement. Maintain an asset inventory with file path, format, role, source, license, approximate size, and whether it is currently referenced.

### Quaternius pack references requested for consideration

These are suggested sources, not proof that model files are already installed. The project agent should check pack page, license, exact edition, file formats, and local availability before use:

- Buildings Pack — `https://quaternius.com/packs/buildings.html` — street-side buildings and facades.
- Downtown City MegaKit — `https://quaternius.com/packs/downtowncitymegakit.html` — modular city/street architecture.
- Ultimate Furniture Pack — `https://quaternius.com/packs/ultimatefurniture.html` — interior furniture.
- Furniture Pack — `https://quaternius.com/packs/furniture.html` — supplementary furniture.
- Farm Animal Pack — `https://quaternius.com/packs/farmanimal.html` — cow and other farm animals.
- Ultimate Animated Animal Pack — `https://quaternius.com/packs/ultimateanimatedanimals.html` — animal rigs/animations.
- Ultimate Animated Character Pack — `https://quaternius.com/packs/ultimatedanimatedcharacter.html` — human character models.
- Universal Animation Library — `https://quaternius.com/packs/universalanimationlibrary.html` — humanoid animations.
- Universal Animation Library 2 — `https://quaternius.com/packs/universalanimationlibrary2.html` — additional humanoid motions.
- Cars Pack — `https://quaternius.com/packs/cars.html` — optional street traffic/parked vehicles.
- Modular Train Pack — `https://quaternius.com/packs/modulartrain.html` — optional only if a train is narratively justified.
- Ships Pack — `https://quaternius.com/packs/ships.html` — optional only if a harbor is narratively justified.
- Animated Cute Fish Pack — `https://quaternius.com/packs/cutefish.html` — optional aquarium/harbor feature only if it fits the final level.

Prefer exact, compatible formats already supported by the existing project. Do not build a large custom importer before inspecting the engine and assets. Do not add unrelated packs merely to increase asset count. The train, ships, and fish are optional and not necessary for the core hotel mystery.

Use assets according to their stated license. Keep attribution/license files when required. Do not fetch protected third-party media or misrepresent procedural stand-ins as pack assets.

---

## 7. Hardware/performance requirements (8 GB RAM PC)

Target a stable, comfortable frame rate on the user’s actual machine; do not assume a powerful GPU. Ask for or inspect CPU/GPU/OS if relevant. Establish a baseline before importing assets.

- Build a **small, dense level**, not an enormous open city.
- Keep only the current area’s expensive resources active; use scene/area streaming or unload distant interiors when supported.
- Import only chosen models from packs. Do not load all pack content at runtime.
- Prefer shared materials/atlases, instancing, LODs, and reused meshes.
- Set sensible triangle budgets for the player camera distance.
- Compress textures using formats supported by the target GPU. Use authored texture sizes appropriate to the object; avoid blanket 4K/8K maps.
- Use baked lighting and restrained shadow casters; limit dynamic lights, transparencies, reflections, and post-processing.
- Avoid dense real-time foliage, unnecessary physics bodies, large uncompressed audio, and duplicating model data.
- Test in the game after each scene/asset milestone; track memory, loading time, frame rate, and worst-case scene.
- Keep source assets organized and distinguish source downloads from runtime imports.

Visual quality still matters: optimization means selective detail and efficient delivery, not making all assets primitive or unfinished.

---

## 8. Cleanup and safe file management

The requester wants unnecessary disk-heavy files removed, but the current project must remain intact. Follow this order:

1. Make a dated backup or version-control commit before cleanup or concept conversion.
2. Inspect the project tree, project configuration, all scene/script references, import metadata, and asset usage.
3. Identify generated caches/build outputs (for example engine import caches, temporary exports, logs, duplicate archives, and unused downloaded packs) separately from source assets.
4. Delete only files proven regenerable or completely unreferenced and approved by the project’s workflow. Prefer the engine’s own clean/import tooling when available.
5. Never delete `safe.glb`, existing models, textures, animations, scenes, source project files, license documents, or reference media without checking references and keeping a backup.
6. Keep only the chosen runtime assets in the build; archive or remove unused source downloads only after confirming they are not needed for editing/reimport.
7. Record what was removed, why, and how much space was recovered.

The current root inventory observed when this brief was created was small: `index.html`, `README.md`, `safe.glb`, and an `assets` directory. No large model archives were present in the checked tree. Do not claim cleanup or asset integration unless it actually happened.

---

## 9. Recommended production phases and acceptance criteria

### Phase 0 — Project audit and preservation

- Identify engine/version, entry scene, input system, current models, rendering path, platform target, and hardware.
- Preview `safe.glb` and existing models inside the actual engine.
- Back up project; inventory assets and licenses.
- Remove only verified junk/caches.

**Done when:** the current project opens, original assets are safe, and a realistic asset-reuse plan is documented.

### Phase 1 — Vertical slice blockout

- Implement third-person movement, camera collision, interactions, and notebook.
- Connect reception, kitchen, corridor, garden/cow area, prep room, rooftop, and street.
- Test the full story route with temporary geometry.

**Done when:** the complete mystery can be played end to end without dead ends or broken triggers.

### Phase 2 — Asset integration and visual production

- Integrate selected real building, furniture, character, and cow assets after checking scale, pivots, textures, license, and rig compatibility.
- Reuse and improve current project assets, including `safe.glb` if appropriate.
- Finish one hero space at a time: lobby/street, kitchen/service route, garden, rooftop.
- Add materials, architectural trim, props, signs, and set dressing.

**Done when:** no obvious placeholder blocks remain in the player-facing route and key assets are integrated correctly.

### Phase 3 — Character animation and cinematics

- Add Jeetu, Jaiuu, chef/receptionist/worker NPCs, and the cow.
- Implement locomotion, gaze, dialogue gestures, cow grazing/chewing, Jeetu’s anger reaction, Jaiuu’s hug, and cake cutting.
- Check contact, timing, camera composition, and transitions.

**Done when:** all story characters animate naturally and the ending plays clearly without clipping or stiff poses.

### Phase 4 — Audio, atmosphere, and polish

- Add rain, room tone, footsteps by surface, kitchen sounds, service lift, garden ambience, subtle clue cues, rooftop ambience, and voice/dialogue presentation as available.
- Polish lighting, camera, UI, notebook, subtitles, and save/checkpoint behavior.
- Tune performance for the 8 GB target.

**Done when:** the game’s audio/visual cues support investigation and the reveal feels emotionally complete.

### Phase 5 — Testing and delivery

- Test the entire route repeatedly, including missed clues, repeat interactions, collision edges, window resizing, and input focus.
- Test a low-quality and default-quality preset on the target PC.
- Check memory, load times, frame pacing, and asset references.
- Provide a clear launch method and a concise change list.

**Done when:** the game launches reliably, can be completed, and has no visible broken placeholder or missing-asset errors.

---

## 10. UX, accessibility, and content details

- Provide subtitles for all dialogue, readable at typical screen size.
- Use a clean notebook UI with evidence categories, objectives, and short readable clue text.
- Include adjustable mouse sensitivity and audio levels; support windowed mode.
- Avoid relying on color alone to communicate clue status.
- Use strong contrast for interaction prompts, with optional reduced camera shake and motion effects.
- Keep language affectionate and personal. Names must be exactly **Jeetu** and **Jaiuu**.
- Keep the cow scene affectionate, not threatening or humiliating.
- Do not use copyrighted music or unlicensed voice recordings. Use original/appropriately licensed audio.

---

## 11. Do not do

- Do not present a basic primitive blockout as “highly realistic” or production-complete.
- Do not delete existing models because a file’s name is unfamiliar.
- Do not import every asset in every pack or create a huge open world.
- Do not claim an external pack is integrated unless its actual files are present and used in the project.
- Do not add unrelated cars, trains, ships, or fish unless the final world/story gives them a real purpose.
- Do not redesign Jeetu’s birthday story into combat or horror.
- Do not add placeholder dialogue, missing-file stubs, or fake download assets as if they were complete.
- Do not remove caches or source assets without checking project references and backups.

---

## Final quality target

The final result should feel like a **small, polished, highly realistic 3D detective game** made specifically for Jeetu: a detailed and believable venue and street, carefully dressed rooms, convincing characters and animal, tactile clues, a gently suspenseful investigation, the unexpectedly funny cow conversation, and a properly staged heartfelt birthday ending.

**Minute detail is required throughout the visible game world. Reuse and improve current assets wherever they fit. Keep the level compact and optimize intelligently for the 8 GB RAM PC without sacrificing the requested visual quality.**