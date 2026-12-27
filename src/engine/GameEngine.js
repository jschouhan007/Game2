import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  GAME_STATES,
  STORY_CONFIG,
  updateCowCompanion,
  checkProximityInteractable,
  advanceFinaleFlow,
} from '../config/storyConfig.js';
import { SoundEngine } from '../audio/SoundEngine.js';
import { ProceduralTextures } from '../scenes/ProceduralTextures.js';
import { CityBuilder } from '../scenes/CityBuilder.js';
import { Map3DScene, geoToWorld, getIndiaElevation } from '../scenes/Map3DScene.js';
import { TrainSystem } from '../scenes/TrainSystem.js';
import { BusSystem } from '../scenes/BusSystem.js';
import { FinaleScene } from '../scenes/FinaleScene.js';
import { FootstepGuide } from '../scenes/FootstepGuide.js';
import { LivingWorld, ScenicRideBackdrop } from '../scenes/LivingWorld.js';
import {
  loadSave,
  writeSave,
  clearSave,
  DEFAULT_SETTINGS,
  DEFAULT_WARDROBE,
} from '../utils/storage.js';
import {
  createJeetuRig,
  createCowRig,
  createJaiuuRig,
  createNPCRig,
  createTNTCrate,
  createCupcake,
  createTreasureChest,
} from '../scenes/Characters.js';

function detectSoftwareGl(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export class GameEngine {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.onStateChange = onStateChange;
    this.sound = new SoundEngine();

    this.state = GAME_STATES.TITLE;
    this.difficultyId = 'cozy';
    this.maxHearts = 5;
    this.hearts = 5;
    this.cityIndex = 0;
    this.cupcakes = 0;
    this.chestsOpened = 0;
    this.treasures = [];
    this.introPage = 0;
    this.dialogue = null;
    this.activeNpc = null;
    this.interactedIds = new Set();
    this.paused = false;
    this.muted = false;
    this.toast = null;
    this.toastTimer = 0;
    this.mapPeek = false;
    this.hasTicket = false;
    this.selectedMapCityId = null;
    this.guideOverride = null;
    this.guideLabel = '';
    this.boardingStage = 'idle';
    this.boardingTimer = 0;
    this.boardingWalkPhase = 'approach';
    this.boardingHornSecondDone = false;
    this._snapCameraNextFrame = false;
    this._departureLookX = 0;
    this.arrivalOnlyMode = false;
    this.doorAlreadyOpen = false;
    this.boardingDoor = { x: 40, z: -15.65, stepZ: -17.15 };

    // Special interactive scenes (Gurudwara Sarovar & Walk-In Temples)
    this.sarovarMode = 'choose'; // 'choose' | 'feed' | 'watch'
    this.templeName = '';
    this.activeTempleLandmark = null;
    this.templeBlessingTimer = 0;
    this.breadCooldown = 0;
    this._lastManualOrbitTime = -99;
    this._camFollowVel = 0;
    this.petTimer = 0;
    this._cowBellAccum = 0;
    this.sarovarPondCenter = { x: 0, z: 23.6 };

    // Immersive Living World, Collectibles, Buffs, Rides & Landmark Photo Mode
    this.unlockedChestIds = new Set();
    this.collectedNoteIds = new Set();
    this.activeNote = null;
    this.capturedPhotos = [];
    this.photoFlash = 0;
    this.activeBuff = null; // { type, label, timer }
    this.eatTimer = 0;
    this.giftsCollected = [];
    this.activeGift = null;
    this.giftHoldTimer = 0;
    this.activeParkLandmark = null;
    this.parkRideType = 'merry'; // 'merry' | 'swing' | 'seesaw'
    this.parkRideAngle = 0;
    this.cowIdleTime = 0;
    this.cowCallTimer = 0;
    this.cowCallCooldown = 0;
    this.cowResting = false;
    this.ticketStamped = false;
    this.rideWaveTimer = 0;
    this.diyasReleased = 0;

    // Persistent settings, wardrobe & saved-game detection
    const saved = loadSave();
    this.hasSavedGame = !!(saved && (saved.cityIndex > 0 || saved.cupcakes > 0 || (saved.giftsCollected?.length || 0) > 0 || (saved.collectedNoteIds?.length || 0) > 0));
    this.settings = { ...DEFAULT_SETTINGS, ...(saved?.settings || {}) };
    this.wardrobe = { ...DEFAULT_WARDROBE, ...(saved?.wardrobe || {}) };
    this.sound.setVolumes(this.settings);
    this.sound.setWeatherAudio(this.settings.weather);
    this._stepAccum = 0;
    this._dustAccum = 0;
    this._rippleAccum = 0;
    this._birdScatterCooldown = 0;
    this._windowRideChimeDone = false;

    // Finale tracking
    this.excusesPopped = [];
    this.excuseReply = '';
    this.rageTimer = 0;
    this.hugTimer = 0;
    this.blowProgress = 0;
    this.cutComplete = false;

    // True 3D open-world movement input + mobile joystick vector
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    this.dashCooldown = 0;
    this.dashMaxCooldown = 1.65;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.camShake = 0;

    // Third-person 3D orbit camera angles (Minecraft/GTA style!)
    this.camYaw = 0.0;
    this.camPitch = 0.36;
    this.camDist = 11.5;
    this.draggingOrbit = false;
    this.lastPtr = { x: 0, y: 0 };

    // Player & companion true 3D state (south promenade facing central fountain!)
    this.player = { x: 0, y: 0.06, z: 12.2, vx: 0, vy: 0, vz: 0, yaw: Math.PI, grounded: true, jumpsLeft: 2 };
    this.cow = { joined: false, x: 17.5, y: 0, z: 8.5, vy: 0, yaw: -2.0, speed: 0, headTiltAngle: 0, stampedeTimer: 0, stampedeDirX: 1, stampedeDirZ: 0 };

    this.cityEntities = {
      group: null,
      colliders: [],
      npcs: [],
      hazards: [],
      chests: [],
      cupcakes: [],
      particles: [],
      cowActor: null,
      jaiuuActor: null,
    };

    // Map raycasting
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.mapLabels = [];

    // Scratch math objects (zero GC in loop)
    this._camTargetPos = new THREE.Vector3();
    this._camLookAt = new THREE.Vector3();
    this._lastTime = 0;
    this._elapsed = 0;
    this._rafId = 0;
    this._disposed = false;
    this._uiSyncAccum = 0;
    this._lastMapRaycast = 0;

    this._initRenderer();
    this._initScenes();
    this._bindEvents();
    this.loadCity(0);
    this._emitUI(true);
    this._loop(performance.now());
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.isSoftwareGl = detectSoftwareGl(this.renderer.getContext());
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    // Natural crisp ACES Filmic tone mapping WITHOUT UnrealBloomPass haze/glow!
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);

    this.camera = new THREE.PerspectiveCamera(48, Math.max(1, w) / Math.max(1, h), 0.1, 450);
    this.camera.position.set(-18, 9, 20);

    this.mapCamera = new THREE.PerspectiveCamera(42, Math.max(1, w) / Math.max(1, h), 0.1, 220);
    this.mapCamera.position.set(-2.5, 22.5, 26.5);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.textures = new ProceduralTextures(this.renderer);
    this.cityBuilder = new CityBuilder(this.textures);
    this.mapScene = new Map3DScene(STORY_CONFIG, this.textures);
    this.train = new TrainSystem(this.textures);
    this.bus = new BusSystem(this.textures);
    this.finale = new FinaleScene(this.textures);

    // Interactive OrbitControls for the 3D India Map (hover, rotate, pan, pinch-zoom!)
    this.mapControls = new OrbitControls(this.mapCamera, this.canvas);
    this.mapControls.enableDamping = !this.isSoftwareGl;
    this.mapControls.dampingFactor = 0.07;
    this.mapControls.enablePan = true;
    this.mapControls.screenSpacePanning = false;
    this.mapControls.minDistance = 4.2;
    this.mapControls.maxDistance = 46;
    this.mapControls.maxPolarAngle = Math.PI * 0.47;
    this.mapControls.target.set(-1.5, 0.4, 0.6);
    this.mapControls.enabled = false;
  }

  _initScenes() {
    this.jeetuRig = createJeetuRig();
    this.scene.add(this.jeetuRig.root);
    this.scene.add(this.train.group);
    this.scene.add(this.bus.group);
    this.scene.add(this.finale.group);
    this.footsteps = new FootstepGuide(46);
    this.scene.add(this.footsteps.group);
    this.livingWorld = new LivingWorld();
    this.mapScene.scene.environment = this.envRT.texture;

    // Dedicated Scenic Window-Ride mini scene shown between cities!
    this.scenicScene = new THREE.Scene();
    this.scenicScene.background = new THREE.Color(0x8ec5e8);
    this.scenicScene.fog = new THREE.Fog(0xb6dcf2, 18, 62);
    this.scenicScene.add(new THREE.HemisphereLight(0xfff6e5, 0x5d8442, 1.3));
    const scSun = new THREE.DirectionalLight(0xffe7ba, 1.8);
    scSun.position.set(16, 22, 10);
    this.scenicScene.add(scSun);
    this.scenicBackdrop = new ScenicRideBackdrop();
    this.scenicBackdrop.group.visible = true;
    this.scenicScene.add(this.scenicBackdrop.group);
    this.scenicCamera = new THREE.PerspectiveCamera(48, this.camera.aspect, 0.1, 140);
    this.scenicCamera.position.set(0, 0.7, 5.4);
    this.scenicCamera.lookAt(0, 0.4, -18);
  }

  _currentCity() {
    return STORY_CONFIG.cities[this.cityIndex];
  }

  _isBusCity() {
    return this._currentCity()?.transportType === 'bus';
  }

  _activeTransport() {
    return this._isBusCity() ? this.bus : this.train;
  }

  _isMapActive() {
    return (
      this.state === GAME_STATES.MAP_INTRO ||
      this.state === GAME_STATES.CLOUD_TRANSITION ||
      this.state === GAME_STATES.MAP_TRAVEL ||
      this.mapPeek
    );
  }

  _syncMapControlsEnabled() {
    const active =
      this.state === GAME_STATES.MAP_INTRO || this.mapPeek;
    this.mapControls.enabled = active;
  }

  _focusMapOnCity(city) {
    if (!city?.geo) return;
    const w = geoToWorld(city.geo.lon, city.geo.lat);
    const y = getIndiaElevation(city.geo.lon, city.geo.lat);
    this.mapControls.target.set(w.x, y, w.z);
    this.mapCamera.position.set(w.x + 2.5, y + 15.5, w.z + 18.0);
    this.mapControls.update();
  }

  _clearCityEntities() {
    if (this.cityEntities.group) this.scene.remove(this.cityEntities.group);
    this.cityEntities.npcs.forEach((n) => this.scene.remove(n.rig.root));
    this.cityEntities.hazards.forEach((h) => this.scene.remove(h.rig.root));
    this.cityEntities.chests.forEach((c) => this.scene.remove(c.rig.root));
    this.cityEntities.cupcakes.forEach((c) => this.scene.remove(c.mesh));
    this.cityEntities.particles.forEach((p) => this.scene.remove(p.mesh));
    if (this.cityEntities.cowActor) this.scene.remove(this.cityEntities.cowActor.root);
    if (this.cityEntities.jaiuuActor) this.scene.remove(this.cityEntities.jaiuuActor.root);
    if (this.livingWorld) this.livingWorld.clear(this.scene);
    this.cityEntities = {
      group: null,
      colliders: [],
      npcs: [],
      hazards: [],
      chests: [],
      cupcakes: [],
      particles: [],
      cowActor: null,
      jaiuuActor: null,
    };
  }

  loadCity(index) {
    this._clearCityEntities();
    this.cityIndex = Math.max(0, Math.min(STORY_CONFIG.cities.length - 1, index));
    const city = this._currentCity();
    const built = this.cityBuilder.buildCity(city, this.scene);
    this.cityEntities.group = built.group;
    this.cityEntities.colliders = built.colliders || [];
    this.train.reset();
    this.bus.reset();
    this.finale.reset();
    this.finale.group.visible = city.id === 'eastwood';
    this.hasTicket = false;
    this.guideOverride = null;
    this.boardingStage = 'idle';
    this.boardingTimer = 0;
    this.boardingWalkPhase = 'approach';
    this.boardingHornSecondDone = false;
    this._snapCameraNextFrame = false;
    this.arrivalOnlyMode = false;
    this.doorAlreadyOpen = false;
    this.sarovarMode = 'choose';
    this.templeName = '';
    this.activeTempleLandmark = null;
    this.breadCooldown = 0;
    this._camFollowVel = 0;
    this.petTimer = 0;
    this.eatTimer = 0;
    this.activeGift = null;
    this.giftHoldTimer = 0;
    this.activeParkLandmark = null;
    this.activeNote = null;
    this._cowBellAccum = 0;
    this.cowIdleTime = 0;
    this.selectedMapCityId = city.id;

    const sp = city.spawn || { x: 0, z: 12.2 };
    this.player.x = sp.x;
    this.player.z = sp.z;
    this.player.y = this._groundHeightAt(sp.x, sp.z);
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.yaw = Math.PI; // Face north toward the central garden & fountain!
    this.player.grounded = true;
    this.player.jumpsLeft = 2;
    this.camYaw = 0.0; // Camera sits cleanly behind Jeetu on the south promenade looking north!
    this.camPitch = 0.34;
    this.camDist = 11.5;
    this._snapCameraNextFrame = true;

    this.jeetuRig.root.visible = true;
    this.jeetuRig.setAngry(false, 0);
    this.jeetuRig.setGiftDish(null);
    this.jeetuRig.setOutfitColors(this.wardrobe);
    this.jeetuRig.setAccessories(this.unlockedChestIds);

    // Cow companion
    const cowRig = createCowRig(this.textures);
    cowRig.setHeadband(this.cow.joined);
    cowRig.setHeadbandColor(this.wardrobe.cowBandColor);
    cowRig.setAccessories(this.unlockedChestIds);
    this.cityEntities.cowActor = cowRig;
    if (this.cow.joined) {
      this.cow.x = sp.x + 2.8;
      this.cow.z = sp.z + 2.4;
      this.cow.y = 0;
      this.cow.vy = 0;
      cowRig.root.position.set(this.cow.x, 0, this.cow.z);
      this.scene.add(cowRig.root);
    } else if (city.id === 'betma') {
      const cNpc = city.npcs.find((n) => n.isCow);
      this.cow.x = cNpc?.x ?? 18.5;
      this.cow.z = cNpc?.z ?? 10.5;
      this.cow.yaw = cNpc?.rotY ?? -1.8;
      cowRig.root.position.set(this.cow.x, 0, this.cow.z);
      cowRig.root.rotation.y = this.cow.yaw;
      this.scene.add(cowRig.root);
    }

    // NPCs
    for (const npc of city.npcs || []) {
      if (npc.isCow) continue;
      const rig = createNPCRig(npc);
      if (npc.giftDish && this.interactedIds.has(`gift_${npc.id}`) && rig.setGiftVisible) {
        rig.setGiftVisible(false);
      }
      rig.root.position.set(npc.x, 0, npc.z || 0);
      rig.root.rotation.y = npc.rotY || 0;
      this.scene.add(rig.root);
      this.cityEntities.npcs.push({ data: npc, rig });
    }

    // Hazards (TNT crates only; ZERO in Eastwood Village)
    if (city.hasHazards) {
      for (const h of city.hazards || []) {
        if (h.type === 'tnt') {
          const rig = createTNTCrate(this.textures);
          rig.root.position.set(h.x, 0, h.z || 0);
          this.scene.add(rig.root);
          this.cityEntities.hazards.push({ data: h, rig, x: h.x, z: h.z || 0 });
        }
      }
    }

    // Treasure Chests
    for (const ch of city.chests || []) {
      const rig = createTreasureChest(this.textures, ch.kind);
      rig.root.position.set(ch.x, 0, ch.z || 0);
      this.scene.add(rig.root);
      this.cityEntities.chests.push({ data: ch, rig, opened: false, openProgress: 0 });
    }

    // Cupcakes
    for (const [cx, cz] of city.cupcakePts || []) {
      const mesh = createCupcake();
      mesh.position.set(cx, 1.35, cz);
      this.scene.add(mesh);
      this.cityEntities.cupcakes.push({ x: cx, z: cz, mesh, collected: false });
    }

    // Jaiuu waits at Eastwood Village Birthday Gazebo
    if (city.id === 'eastwood') {
      const gz = city.finaleGazebo || { x: 26, z: 0 };
      const jRig = createJaiuuRig();
      jRig.root.position.set(gz.x + 1.2, 0.35, gz.z);
      jRig.root.rotation.y = -Math.PI / 2;
      this.scene.add(jRig.root);
      this.cityEntities.jaiuuActor = jRig;
    }

    this.livingWorld.build(city, this.scene, this.collectedNoteIds);
    this.livingWorld.setWeather(this.settings.weather);
    this.cityBuilder.applyWeather(this.settings.weather);
    this.sound.setWeatherAudio(this.settings.weather);
    this.sound.startCityAmbience(city.id);
    this.mapScene.revealCity(city.id);
    this._showToast(`Act ${city.act} · ${city.name} (${city.timeLabel})`);
    this._emitUI(true);
  }

  _saveProgress() {
    this.hasSavedGame = true;
    writeSave({
      difficultyId: this.difficultyId,
      cityIndex: this.cityIndex,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      cupcakes: this.cupcakes,
      chestsOpened: this.chestsOpened,
      treasures: this.treasures,
      unlockedChestIds: Array.from(this.unlockedChestIds),
      collectedNoteIds: Array.from(this.collectedNoteIds),
      interactedIds: Array.from(this.interactedIds),
      giftsCollected: this.giftsCollected,
      cowJoined: this.cow.joined,
      diyasReleased: this.diyasReleased,
      capturedPhotos: this.capturedPhotos,
      settings: this.settings,
      wardrobe: this.wardrobe,
    });
  }

  continueSavedGame() {
    const saved = loadSave();
    if (!saved) {
      this.startFromTitle();
      return;
    }
    this.sound.unlock();
    this.sound.playClick();
    this.difficultyId = saved.difficultyId || 'cozy';
    this.maxHearts = saved.maxHearts || 5;
    this.hearts = Math.min(this.maxHearts, Math.max(1, saved.hearts || this.maxHearts));
    this.cupcakes = saved.cupcakes || 0;
    this.chestsOpened = saved.chestsOpened || 0;
    this.treasures = Array.isArray(saved.treasures) ? saved.treasures : [];
    this.unlockedChestIds = new Set(saved.unlockedChestIds || []);
    this.collectedNoteIds = new Set(saved.collectedNoteIds || []);
    this.interactedIds = new Set(saved.interactedIds || []);
    this.giftsCollected = Array.isArray(saved.giftsCollected) ? saved.giftsCollected : [];
    this.cow.joined = !!saved.cowJoined;
    this.diyasReleased = saved.diyasReleased || 0;
    this.capturedPhotos = Array.isArray(saved.capturedPhotos) ? saved.capturedPhotos : [];
    this.settings = { ...DEFAULT_SETTINGS, ...(saved.settings || {}) };
    this.wardrobe = { ...DEFAULT_WARDROBE, ...(saved.wardrobe || {}) };
    this.sound.setVolumes(this.settings);
    this.sound.setWeatherAudio(this.settings.weather);
    this.loadCity(saved.cityIndex || 0);
    this.state = GAME_STATES.PLAYING;
    this._syncMapControlsEnabled();
    this._showToast(`Welcome back to ${this._currentCity().name}!`, 2.6);
    this._emitUI(true);
  }

  resetSavedGame() {
    clearSave();
    this.hasSavedGame = false;
    this.restartGame();
    this._showToast('Saved progress cleared!', 2.2);
  }

  updateSettings(partial = {}) {
    this.settings = { ...this.settings, ...partial };
    this.sound.setVolumes(this.settings);
    if (partial.weather) {
      this.sound.setWeatherAudio(partial.weather);
      this.livingWorld.setWeather(partial.weather);
      this.cityBuilder.applyWeather(partial.weather);
    }
    this._saveProgress();
    this._emitUI(true);
  }

  updateWardrobe(partial = {}) {
    this.wardrobe = { ...this.wardrobe, ...partial };
    this.jeetuRig.setOutfitColors(this.wardrobe);
    if (this.cityEntities.cowActor) {
      this.cityEntities.cowActor.setHeadbandColor(this.wardrobe.cowBandColor);
    }
    this._saveProgress();
    this._emitUI(true);
  }

  releaseSarovarDiya() {
    this.sound.unlock();
    if (this.state !== GAME_STATES.SAROVAR_FISH) return;
    this.cityBuilder.releaseFloatingDiya();
    this.diyasReleased++;
    this.cupcakes += 1;
    this.sound.playDiyaFloat();
    const pc = this.sarovarPondCenter || { x: 0, z: 23.6 };
    this.livingWorld.spawnWaterRipple(pc.x, 0.16, pc.z + 3.2, 1.8);
    this._saveProgress();
    this._showToast('A warm floating diya drifts softly across the Sarovar!', 2.8);
    this._emitUI(true);
  }

  ringActiveTempleBell() {
    this.sound.unlock();
    this.sound.playTempleBell();
    this.cityBuilder.ringTempleBell(this.activeTempleLandmark?.type);
    const lm = this.activeTempleLandmark;
    if (lm) {
      this._spawnBurst(lm.x, 4.7, lm.z || 0, 0xfacc15, 10);
    }
    this._showToast('Ding! The brass temple bell echoes warmly!', 2.2);
    this._emitUI(true);
  }

  setParkRideType(type) {
    this.sound.unlock();
    this.sound.playParkLaugh();
    this.parkRideType = ['merry', 'swing', 'seesaw'].includes(type) ? type : 'merry';
    this._emitUI(true);
  }

  feedCowSnack() {
    this.sound.unlock();
    if (!this.cow.joined) return;
    this.sound.playMoo();
    this.sound.playCowBell(1.0);
    this.cow.stampedeTimer = 0.85;
    this.cow.stampedeDirX = Math.sin(this.cow.yaw || 0);
    this.cow.stampedeDirZ = Math.cos(this.cow.yaw || 0);
    this.petTimer = 1.1;
    this._spawnBurst(this.cow.x, 2.1, this.cow.z, 0xf472b6, 12);
    this._spawnBurst(this.cow.x, 2.3, this.cow.z, 0xfbbf24, 8);
    this._showToast('Yum! Jeetu the Cow loves the treat & does happy zoomies!', 2.8);
    this._emitUI(true);
  }

  callCow() {
    this.sound.unlock();
    if (!this.cow.joined || this.state !== GAME_STATES.PLAYING) {
      if (!this.cow.joined) {
        this._showToast('Meet Jeetu the Cow in Betma first!', 2.2);
        this._emitUI(true);
      }
      return;
    }
    if (this.cowCallCooldown > 0.05) return;
    this.sound.playWhistle();
    this.cowCallCooldown = 1.6;
    this.cowCallTimer = 2.8;
    const dist = Math.hypot(this.player.x - this.cow.x, this.player.z - this.cow.z);
    if (dist > 26) {
      // Gently bring the cow back onto the clear path behind Jeetu if stuck far away
      const fx = Math.sin(this.player.yaw || 0);
      const fz = Math.cos(this.player.yaw || 0);
      const city = this._currentCity();
      const target = this._resolveColliders(this.player.x - fx * 6.5, this.player.z - fz * 6.5, 0.9);
      const b = this._enforceTownBounds(target.x, target.z, city);
      this.cow.x = b.x;
      this.cow.z = b.z;
    }
    window.setTimeout(() => {
      if (!this._disposed && this.cow.joined) {
        this.sound.playMoo();
        this.sound.playCowBell(0.95);
      }
    }, 320);
    this._spawnBurst(this.player.x, 2.35, this.player.z, 0xfde047, 7);
    this._spawnBurst(this.cow.x, 2.1, this.cow.z, 0xf472b6, 9);
    this._showToast('Fweet-fweeeet! Calling Jeetu the Cow!', 2.2);
    this._emitUI(true);
  }

  honkRideHorn() {
    this.sound.unlock();
    this.sound.playTrainHorn();
    this.rideWaveTimer = 1.4;
    this._showToast(this._isBusCity() ? 'Honk-honk! Waving to Malwa hills!' : 'CHOO-CHOO! Waving out the window!', 2.0);
    this._emitUI(true);
  }

  playDialogueBlip(pitch = 1.0) {
    this.sound.playDialogueBlip(pitch);
  }

  _spawnBurst(x, y, z, color, count = 12) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.cityEntities.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 10,
        vy: 3 + Math.random() * 6,
        vz: (Math.random() - 0.5) * 10,
        age: 0,
        life: 0.72 + Math.random() * 0.4,
      });
    }
  }

  _showToast(msg, duration = 2.8) {
    this.toast = msg;
    this.toastTimer = duration;
  }

  _groundHeightAt(x, z) {
    const city = this._currentCity();
    const sp = city.stationPos;
    if (sp) {
      const isBus = city.transportType === 'bus';
      const halfLen = isBus ? 14 : 20;
      // Raised concrete Platform 1
      if (x >= sp.x - halfLen && x <= sp.x + halfLen && z >= sp.z - 4.2 && z <= sp.z + 4.2) {
        return 0.85;
      }
      // Walkable west access ramp
      if (x >= sp.x - (halfLen + 6) && x < sp.x - halfLen && z >= sp.z - 2.0 && z <= sp.z + 4.2) {
        return ((x - (sp.x - (halfLen + 6))) / 6) * 0.85;
      }
      // Walkable south avenue stair apron up to Platform 1
      if (Math.abs(x - sp.x) <= 3.6 && z > sp.z + 4.2 && z <= sp.z + 7.2) {
        return Math.max(0, 1 - (z - (sp.z + 4.2)) / 3.0) * 0.85;
      }
    }
    // Eastwood Village central Birthday Gazebo raised deck
    const rCenter = Math.hypot(x, z);
    if (city.id === 'eastwood' && rCenter <= 6.5) {
      return 0.48;
    }
    // Circular garden & inner promenade stepped curbs
    if (rCenter <= 8.35) return 0.11;
    if (rCenter <= 13.85) return 0.06;
    return 0;
  }

  _surfaceFrictionAt(x, z) {
    const city = this._currentCity();
    const sp = city.stationPos;
    if (sp && Math.abs(x - sp.x) <= 20 && Math.abs(z - sp.z) <= 4.2) return 11.5; // concrete platform
    const r = Math.hypot(x, z);
    if (r <= 13.85 || (r >= 15.2 && r <= 22.8)) return 10.5; // crisp cobblestone grip
    return 7.8; // soft lawn grass slight glide
  }

  _enforceTownBounds(x, z, city) {
    const townR = city.townRadius || 35;
    const sp = city.stationPos;
    // Allow north corridor straight out to the Bus Stand / Railway Station platform!
    if (sp && z < -20 && z >= sp.z - 3.8 && Math.abs(x - sp.x) <= (city.transportType === 'bus' ? 14.5 : 19.5)) {
      return { x, z, hit: false, nx: 0, nz: 0 };
    }
    // Allow south ramp up to station platform
    if (sp && z < -18 && z >= sp.z + 4.0 && Math.abs(x - sp.x) <= 4.2) {
      return { x, z, hit: false, nx: 0, nz: 0 };
    }
    const r = Math.hypot(x, z);
    if (r > townR) {
      const nx = -x / r;
      const nz = -z / r;
      return { x: (x / r) * townR, z: (z / r) * townR, hit: true, nx, nz };
    }
    return { x, z, hit: false, nx: 0, nz: 0 };
  }

  _resolveColliders(x, z, r = 0.65) {
    let rx = x;
    let rz = z;
    let hit = false;
    let lastNx = 0;
    let lastNz = 0;
    let lastMat = 'stone';

    // 3 iterative passes prevent corner tunneling between adjacent structures/trees/benches!
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const c of this.cityEntities.colliders) {
        if (c.shape === 'cyl') {
          const dx = rx - c.x;
          const dz = rz - c.z;
          const minD = c.r + r;
          const dSq = dx * dx + dz * dz;
          if (dSq < minD * minD) {
            const d = Math.sqrt(dSq);
            const nx = d > 1e-6 ? dx / d : 0;
            const nz = d > 1e-6 ? dz / d : 1;
            const push = minD - d;
            rx += nx * push;
            rz += nz * push;
            lastNx = nx;
            lastNz = nz;
            lastMat = c.mat || 'stone';
            hit = true;
            moved = true;
          }
        } else {
          const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
          const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
          const dx = rx - closestX;
          const dz = rz - closestZ;
          const dSq = dx * dx + dz * dz;
          if (dSq < r * r) {
            if (dSq > 1e-6) {
              const d = Math.sqrt(dSq);
              const nx = dx / d;
              const nz = dz / d;
              rx += nx * (r - d);
              rz += nz * (r - d);
              lastNx = nx;
              lastNz = nz;
            } else {
              const dL = Math.abs(rx - c.minX);
              const dR = Math.abs(c.maxX - rx);
              const dT = Math.abs(rz - c.minZ);
              const dB = Math.abs(c.maxZ - rz);
              const m = Math.min(dL, dR, dT, dB);
              if (m === dL) { rx = c.minX - r; lastNx = -1; lastNz = 0; }
              else if (m === dR) { rx = c.maxX + r; lastNx = 1; lastNz = 0; }
              else if (m === dT) { rz = c.minZ - r; lastNx = 0; lastNz = -1; }
              else { rz = c.maxZ + r; lastNx = 0; lastNz = 1; }
            }
            lastMat = c.mat || 'stone';
            hit = true;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
    return { x: rx, z: rz, hit, nx: lastNx, nz: lastNz, mat: lastMat };
  }

  _enforceCharacterSpacing(city) {
    const minPlayerNpc = 1.75;
    const minPlayerCow = 2.35;
    const minCowNpc = 2.15;
    let playerMoved = false;
    let cowMoved = false;

    const pushPair = (ax, az, bx, bz, minDist) => {
      const dx = ax - bx;
      const dz = az - bz;
      const d = Math.hypot(dx, dz);
      if (d >= minDist) return null;
      const nx = d > 1e-4 ? dx / d : 0;
      const nz = d > 1e-4 ? dz / d : 1;
      return { nx, nz, overlap: minDist - d };
    };

    // 1. Jeetu <-> NPCs
    for (const n of this.cityEntities.npcs) {
      const nz0 = n.data.z || 0;
      const res = pushPair(this.player.x, this.player.z, n.data.x, nz0, minPlayerNpc);
      if (res) {
        this.player.x += res.nx * res.overlap;
        this.player.z += res.nz * res.overlap;
        playerMoved = true;
      }
    }

    // 2. Jeetu <-> Cow (ALWAYS move the cow — NEVER let the cow push or drag Jeetu!)
    if (this.cityEntities.cowActor && (this.cow.joined || city.id === 'betma')) {
      const res = pushPair(this.player.x, this.player.z, this.cow.x, this.cow.z, minPlayerCow);
      if (res) {
        if (this.cow.joined) {
          this.cow.x -= res.nx * res.overlap;
          this.cow.z -= res.nz * res.overlap;
          cowMoved = true;
        } else {
          this.player.x += res.nx * res.overlap;
          this.player.z += res.nz * res.overlap;
          playerMoved = true;
        }
      }
    }

    // 3. Joined Cow <-> NPCs
    if (this.cow.joined && this.cityEntities.cowActor) {
      for (const n of this.cityEntities.npcs) {
        const nz0 = n.data.z || 0;
        const res = pushPair(this.cow.x, this.cow.z, n.data.x, nz0, minCowNpc);
        if (res) {
          this.cow.x += res.nx * res.overlap;
          this.cow.z += res.nz * res.overlap;
          cowMoved = true;
        }
      }
    }

    if (playerMoved) {
      const b = city.bounds || { minX: -36, maxX: 52, minZ: -32, maxZ: 28 };
      const px = Math.max(b.minX, Math.min(b.maxX, this.player.x));
      const pz = Math.max(b.minZ, Math.min(b.maxZ, this.player.z));
      const pr = this._resolveColliders(px, pz, 0.65);
      this.player.x = pr.x;
      this.player.z = pr.z;
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    }

    if (cowMoved && this.cityEntities.cowActor) {
      const b = city.bounds || { minX: -36, maxX: 52, minZ: -32, maxZ: 28 };
      const cx = Math.max(b.minX, Math.min(b.maxX, this.cow.x));
      const cz = Math.max(b.minZ, Math.min(b.maxZ, this.cow.z));
      const cr = this._resolveColliders(cx, cz, 0.9);
      this.cow.x = cr.x;
      this.cow.z = cr.z;
      this.cityEntities.cowActor.root.position.set(this.cow.x, 0, this.cow.z);
    }
  }

  _isPointInCollider(x, y, z, margin = 0.72) {
    for (const c of this.cityEntities.colliders) {
      const maxH = (c.maxY ?? 12) + 0.55;
      if (y > maxH) continue;
      if (c.shape === 'cyl') {
        const d = Math.hypot(x - c.x, z - c.z);
        if (d < c.r + margin) return true;
      } else if (x > c.minX - margin && x < c.maxX + margin && z > c.minZ - margin && z < c.maxZ + margin) {
        return true;
      }
    }
    return false;
  }

  _resolveCameraCollision(ox, oy, oz, dx, dy, dz, margin = 0.72) {
    const vx = dx - ox;
    const vy = dy - oy;
    const vz = dz - oz;
    const dist = Math.hypot(vx, vy, vz);
    if (dist < 0.05) return { x: dx, y: dy, z: dz, blocked: false };

    const step = 0.22;
    const steps = Math.ceil(dist / step);
    let safeX = ox;
    let safeY = oy;
    let safeZ = oz;
    let blocked = false;

    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const tx = ox + vx * k;
      const ty = oy + vy * k;
      const tz = oz + vz * k;
      if (this._isPointInCollider(tx, ty, tz, margin)) {
        blocked = true;
        break;
      }
      safeX = tx;
      safeY = ty;
      safeZ = tz;
    }

    if (blocked) {
      const safeDist = Math.hypot(safeX - ox, safeZ - oz);
      if (safeDist < 1.65) {
        safeY = Math.max(safeY, oy + 0.85);
      }
    }
    return { x: safeX, y: Math.max(1.55, safeY), z: safeZ, blocked };
  }

  _ejectCameraFromColliders(pos, margin = 0.68) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.cityEntities.colliders) {
        const maxH = (c.maxY ?? 12) + 0.55;
        if (pos.y > maxH) continue;
        if (c.shape === 'cyl') {
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const d = Math.hypot(dx, dz);
          const minR = c.r + margin;
          if (d < minR) {
            const nx = d > 1e-4 ? dx / d : 0;
            const nz = d > 1e-4 ? dz / d : 1;
            pos.x = c.x + nx * minR;
            pos.z = c.z + nz * minR;
          }
        } else if (
          pos.x > c.minX - margin &&
          pos.x < c.maxX + margin &&
          pos.z > c.minZ - margin &&
          pos.z < c.maxZ + margin
        ) {
          const dL = Math.abs(pos.x - (c.minX - margin));
          const dR = Math.abs(c.maxX + margin - pos.x);
          const dT = Math.abs(pos.z - (c.minZ - margin));
          const dB = Math.abs(c.maxZ + margin - pos.z);
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) pos.x = c.minX - margin;
          else if (m === dR) pos.x = c.maxX + margin;
          else if (m === dT) pos.z = c.minZ - margin;
          else pos.z = c.maxZ + margin;
        }
      }
    }
  }

  // --- Public UI Actions ---
  setDifficulty(id) {
    this.sound.unlock();
    this.sound.playClick();
    const diff = STORY_CONFIG.difficulties[id] || STORY_CONFIG.difficulties.cozy;
    this.difficultyId = diff.id;
    this.maxHearts = diff.hearts;
    this.hearts = diff.hearts;
    this._emitUI(true);
  }

  startFromTitle() {
    this.sound.unlock();
    this.sound.playClick();
    this.state = GAME_STATES.INTRO_STORYBOOK;
    this.introPage = 0;
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  nextIntroPage() {
    this.sound.unlock();
    this.sound.playClick();
    if (this.introPage < STORY_CONFIG.introPages.length - 1) {
      this.introPage++;
    } else {
      this.state = GAME_STATES.MAP_INTRO;
      this.mapScene.resetFog();
      this.mapControls.target.set(-1.2, 0.5, 0.2);
      this.mapCamera.position.set(-2.5, 23.0, 26.5);
      this.mapControls.update();
    }
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  skipIntroToMap() {
    this.sound.unlock();
    this.sound.playClick();
    this.state = GAME_STATES.MAP_INTRO;
    this.mapScene.resetFog();
    this.mapControls.target.set(-1.2, 0.5, 0.2);
    this.mapCamera.position.set(-2.5, 23.0, 26.5);
    this.mapControls.update();
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  focusMapCity(cityId) {
    const city = STORY_CONFIG.cities.find((c) => c.id === cityId);
    if (!city) return;
    this.sound.playClick();
    this.selectedMapCityId = cityId;
    this._focusMapOnCity(city);
    this._emitUI(true);
  }

  travelToCity(cityId) {
    const idx = STORY_CONFIG.cities.findIndex((c) => c.id === cityId);
    if (idx < 0) return;
    this.sound.unlock();
    this.sound.playTrainHorn();
    this.mapPeek = false;
    this.selectedMapCityId = cityId;
    this.loadCity(idx);
    this.state = GAME_STATES.PLAYING;
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  guideToStation() {
    this.sound.unlock();
    this.sound.playClick();
    const city = this._currentCity();
    if (!city?.stationPos) return;
    const isBus = city.transportType === 'bus';
    this.guideOverride = this.hasTicket ? 'door' : 'counter';
    this._showToast(
      this.hasTicket
        ? isBus
          ? 'Footsteps now lead to the AC Express Bus door!'
          : 'Footsteps now lead to BDAY EXP Coach B1 door!'
        : isBus
        ? `Footsteps now lead to ${city.name} Bus Stand Ticket Counter!`
        : `Footsteps now lead to ${city.name} Ticket Counter!`,
      2.6
    );
    this._emitUI(true);
  }

  resetMapOverview() {
    this.sound.playClick();
    this.mapControls.target.set(-1.2, 0.5, 0.2);
    this.mapCamera.position.set(-2.5, 23.5, 27.0);
    this.mapControls.update();
  }

  startJourneyFromMap() {
    this.sound.unlock();
    this.sound.playDash();
    this.state = GAME_STATES.CLOUD_TRANSITION;
    this.mapScene.startCloudTransition();
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  toggleMute() {
    this.sound.unlock();
    this.muted = !this.muted;
    this.sound.setMuted(this.muted);
    this._emitUI(true);
  }

  togglePause() {
    this.paused = !this.paused;
    this._emitUI(true);
  }

  toggleMapPeek() {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.sound.playClick();
    this.mapPeek = !this.mapPeek;
    if (this.mapPeek) {
      this._focusMapOnCity(this._currentCity());
    }
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  setJoystick(x, y) {
    this.joy.x = Math.max(-1, Math.min(1, x));
    this.joy.y = Math.max(-1, Math.min(1, y));
  }

  triggerJump() {
    this.sound.unlock();
    if (this.state !== GAME_STATES.PLAYING || this.paused) return;
    if (this.player.jumpsLeft > 0) {
      const isDouble = this.player.jumpsLeft === 1;
      const jumpBoost = this.activeBuff && (this.activeBuff.type === 'jump' || this.activeBuff.type === 'both') ? 1.28 : 1.0;
      this.player.vy = (isDouble ? 13.0 : 14.5) * jumpBoost;
      this.player.grounded = false;
      this.player.jumpsLeft--;
      this.sound.playJump(isDouble);
    }
  }

  triggerDash() {
    this.sound.unlock();
    if (this.state === GAME_STATES.FINALE_EXCUSES) {
      const next = STORY_CONFIG.excuseBubbles.find((b) => !this.excusesPopped.includes(b.id));
      if (next) this.popExcuseBubble(next.id);
      return;
    }
    if (this.state !== GAME_STATES.PLAYING || this.paused) return;
    if (this.dashCooldown > 0) return;

    this.dashTimer = 0.28;
    this.dashCooldown = this.dashMaxCooldown;
    this.sound.playDash();
    if (this.cow.joined) {
      this.cow.stampedeTimer = 0.48;
      this.cow.stampedeDirX = Math.sin(this.player.yaw);
      this.cow.stampedeDirZ = Math.cos(this.player.yaw);
      this.sound.playMoo();
      this._showToast('MOOO!! Cow Stampede Dash!', 1.5);
      this._spawnBurst(this.cow.x, 0.45, this.cow.z, 0xd8cbb6, 10);
    }
    this._emitUI(true);
  }

  triggerInteract() {
    this.sound.unlock();
    if (this.state === GAME_STATES.DIALOGUE) {
      if (this.activeGift) this.acceptShopGift();
      else this.advanceDialogue();
      return;
    }
    if (this.state === GAME_STATES.TICKET_COUNTER) {
      this.confirmTicketPurchase();
      return;
    }
    if (this.state !== GAME_STATES.PLAYING || this.paused) return;
    const city = this._currentCity();
    const prox = checkProximityInteractable(this.player, city, this.interactedIds, this.hasTicket, this.cow);
    if (!prox) return;

    if (prox.kind === 'ticket') {
      this.sound.playClick();
      this.state = GAME_STATES.TICKET_COUNTER;
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'train_locked') {
      this.sound.playClick();
      this.guideOverride = 'counter';
      this._showToast(
        this._isBusCity()
          ? 'Buy your bus ticket at the Bus Stand counter first!'
          : 'Buy your ticket at the Ticket Counter first! Follow the footsteps.',
        2.8
      );
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'train') {
      this._beginAutomaticTrainBoarding();
      return;
    }

    if (prox.kind === 'pet_cow') {
      this.sound.unlock();
      this.petTimer = 1.45;
      this.cow.speed = 0;
      this.cow.headTiltAngle = 0.48;
      // Turn Jeetu and the cow fondly toward each other
      const dx = this.cow.x - this.player.x;
      const dz = this.cow.z - this.player.z;
      this.player.yaw = Math.atan2(dx, dz);
      this.cow.yaw = Math.atan2(-dx, -dz);
      this.jeetuRig.root.rotation.y = this.player.yaw;
      if (this.cityEntities.cowActor) {
        this.cityEntities.cowActor.root.rotation.y = this.cow.yaw;
      }
      this.sound.playMoo();
      this.sound.playCowBell(1.0);
      this._spawnBurst(this.cow.x, 1.9, this.cow.z, 0xf472b6, 9);
      this._spawnBurst(this.cow.x, 2.1, this.cow.z, 0xfacc15, 5);
      this._showToast('Jeetu the Cow tilts her head happily & rings her brass bell!', 2.4);
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'sarovar') {
      this.sound.unlock();
      this.sound.playClick();
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      const pondX = prox.target.x;
      const pondZ = prox.target.z;
      this.sarovarPondCenter = { x: pondX, z: pondZ };
      this.state = GAME_STATES.SAROVAR_FISH;
      this.sarovarMode = 'choose';
      this.breadCooldown = 0.6;
      // Seat Jeetu clearly on the stepped marble north rim facing south over the fish!
      this.player.x = pondX;
      this.player.z = pondZ - 4.78;
      this.player.y = 0.56;
      this.player.vx = 0;
      this.player.vz = 0;
      this.player.yaw = 0; // face +Z (south toward pond center & fish)
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = this.player.yaw;
      // Adjustable 3rd-person orbit POV behind & slightly side-on showing Jeetu seated + pond & fish!
      this.camYaw = 2.65;
      this.camPitch = 0.44;
      this.camDist = 8.4;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'sticky_note') {
      const note = prox.target;
      this.sound.playNoteRustle();
      this.interactedIds.add(note.id);
      this.collectedNoteIds.add(note.id);
      this.livingWorld.markNoteCollected(note.id);
      this.cupcakes += note.bonusCupcakes || 3;
      this.activeNote = note;
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      this._spawnBurst(note.x, 1.8, note.z, 0xfef08a, 12);
      this._showToast(`Sticky Note #${this.collectedNoteIds.size}/10 found! +${note.bonusCupcakes || 3} Cupcakes`, 2.6);
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'snack') {
      const sn = prox.target;
      this.sound.playSipBite();
      this.eatTimer = 1.4;
      if (sn.buff === 'heal_speed') {
        this.hearts = this.maxHearts;
      }
      const bType = sn.buff === 'heal_speed' ? 'speed' : sn.buff;
      this.activeBuff = {
        type: bType,
        label: bType === 'jump' ? 'Super Jump' : bType === 'both' ? 'Speed + Jump' : 'Speed Boost',
        timer: sn.buffDuration || 10,
      };
      this.cupcakes += 2;
      this._spawnBurst(this.player.x, 2.0, this.player.z, 0xfbbf24, 12);
      this._spawnBurst(this.player.x, 2.1, this.player.z, 0xf472b6, 6);
      this._showToast(sn.toast || `Delicious ${sn.name}!`, 2.8);
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'park_ride') {
      this.sound.unlock();
      this.sound.playParkLaugh();
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      this.activeParkLandmark = prox.target.lm;
      this.parkRideAngle = 0;
      this.state = GAME_STATES.PARK_RIDE;
      this.camYaw = 0.6;
      this.camPitch = 0.42;
      this.camDist = 9.2;
      this._snapCameraNextFrame = true;
      this._showToast('Whee! Drag to orbit while spinning on the merry-go-round!', 2.6);
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'temple') {
      this.sound.unlock();
      this.sound.playChestOpen(); // warm bell/chime
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      const lm = prox.target.lm;
      const ry = lm.rotY || 0;
      this.state = GAME_STATES.TEMPLE_PRAYER;
      this.activeTempleLandmark = lm;
      this.templeName = lm.name || 'Sacred Mandir';
      this.templeBlessingTimer = 0;
      // Walk Jeetu gracefully inside the open mandapa slightly to the side so both Jeetu AND the idols stay clearly framed!
      const rx0 = Math.cos(ry);
      const rz0 = -Math.sin(ry);
      this.player.x = lm.x + 1.85 * Math.sin(ry) - rx0 * 1.15;
      this.player.z = (lm.z || 0) + 1.85 * Math.cos(ry) - rz0 * 1.15;
      this.player.y = 0.26;
      this.player.vx = 0;
      this.player.vz = 0;
      this.player.yaw = ry + Math.PI - 0.18; // face inward toward the altar & idols
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = this.player.yaw;
      this._spawnBurst(lm.x - 0.8 * Math.sin(ry), 4.6, (lm.z || 0) - 0.8 * Math.cos(ry), 0xf59e0b, 14);
      this._snapCameraNextFrame = true;
      this._emitUI(true);
      return;
    }

    const npc = prox.target;
    this.activeNpc = npc;
    this.sound.playClick();
    if (npc.isCow) {
      this.sound.playMoo();
      if (this.cow.joined) {
        this._showToast('Jeetu the Cow happily moos & shakes her brass bell!', 2.0);
        return;
      }
    }
    // Maintain comfortable conversation spacing so Jeetu never overlaps NPC or cow
    const targetX = npc.isCow ? this.cow.x : npc.x;
    const targetZ = npc.isCow ? this.cow.z : (npc.z || 0);
    const minDlgDist = npc.isCow ? 2.65 : 2.15;
    const ddX = this.player.x - targetX;
    const ddZ = this.player.z - targetZ;
    const dNow = Math.hypot(ddX, ddZ);
    if (dNow < minDlgDist) {
      const nx = dNow > 1e-4 ? ddX / dNow : 0;
      const nz = dNow > 1e-4 ? ddZ / dNow : -1;
      const adj = this._resolveColliders(targetX + nx * minDlgDist, targetZ + nz * minDlgDist, 0.65);
      this.player.x = adj.x;
      this.player.z = adj.z;
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    }

    // Shopkeeper birthday gift handoff (once per shop before regular dialogue!)
    if (!npc.isCow && npc.giftDish && !this.interactedIds.has(`gift_${npc.id}`)) {
      this.interactedIds.add(`gift_${npc.id}`);
      const giftItem = npc.giftItem || {};
      this.giftsCollected.push({
        id: npc.id,
        shopName: npc.shopName || npc.role,
        dishName: giftItem.name || npc.giftDish,
        npcName: npc.name,
        cityName: city.name,
      });
      this.activeGift = {
        npcId: npc.id,
        npcName: npc.name,
        role: npc.role,
        shopName: npc.shopName || npc.role,
        dishName: giftItem.name || npc.giftDish,
        dishType: npc.giftDish,
        quote: npc.giftQuote || `Happy Birthday! Jaiuu asked me to give you this ${giftItem.name || 'treat'}!`,
        bonusCupcakes: giftItem.bonusCupcakes || 3,
        buffLabel: giftItem.buffLabel || 'Speed Boost',
        buff: giftItem.buff || 'speed',
        buffDuration: giftItem.buffDuration || 12,
      };
      const npcEntry = this.cityEntities.npcs.find((n) => n.data.id === npc.id);
      if (npcEntry?.rig?.setOffering) npcEntry.rig.setOffering(true);
      this.sound.playChestOpen();
      this._spawnBurst(targetX, 1.9, targetZ, 0xfbbf24, 10);
      this._spawnBurst(targetX, 2.0, targetZ, 0xf472b6, 6);
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      this.dialogue = null;
      this.state = GAME_STATES.DIALOGUE;
      this._emitUI(true);
      return;
    }

    this.state = GAME_STATES.DIALOGUE;
    this.dialogue = {
      npcName: npc.name,
      role: npc.role,
      lines: npc.dialogue,
      index: 0,
    };
    this._emitUI(true);
  }

  acceptShopGift() {
    this.sound.unlock();
    const gift = this.activeGift;
    if (!gift) return;
    this.sound.playSipBite();
    this.activeGift = null;

    // Grant cupcakes + signature buff
    this.cupcakes += gift.bonusCupcakes || 3;
    if (gift.buff === 'heal_speed') {
      this.hearts = this.maxHearts;
    }
    const bType = gift.buff === 'heal_speed' ? 'speed' : gift.buff;
    this.activeBuff = {
      type: bType,
      label: bType === 'jump' ? 'Super Jump' : bType === 'both' ? 'Speed + Jump' : 'Speed Boost',
      timer: gift.buffDuration || 12,
    };

    // Hide NPC's offered dish and place it right in Jeetu's hand!
    const npcEntry = this.cityEntities.npcs.find((n) => n.data.id === gift.npcId);
    if (npcEntry?.rig) {
      npcEntry.rig.setOffering?.(false);
      npcEntry.rig.setGiftVisible?.(false);
    }
    this.jeetuRig.setGiftDish(gift.dishType);
    this.giftHoldTimer = 3.2;
    this.eatTimer = 2.4;

    this._spawnBurst(this.player.x, 2.0, this.player.z, 0xfbbf24, 12);
    this._spawnBurst(this.player.x, 2.1, this.player.z, 0xf472b6, 8);
    this._showToast(`Received ${gift.dishName} from Jaiuu! +${gift.bonusCupcakes} Cupcakes`, 3.2);
    this._saveProgress();

    const npc = this.activeNpc;
    if (npc && !this.interactedIds.has(npc.id) && npc.dialogue?.length) {
      this.dialogue = {
        npcName: npc.name,
        role: npc.role,
        lines: npc.dialogue,
        index: 0,
      };
      this.state = GAME_STATES.DIALOGUE;
    } else {
      if (npc) this.interactedIds.add(npc.id);
      this.activeNpc = null;
      this.dialogue = null;
      this.state = GAME_STATES.PLAYING;
    }
    this._emitUI(true);
  }

  confirmTicketPurchase() {
    this.sound.unlock();
    this.sound.playTicketStamp();
    this.ticketStamped = true;
    this.hasTicket = true;
    this.guideOverride = 'door';
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    const city = this._currentCity();
    const isBus = city.transportType === 'bus';
    const nextName = STORY_CONFIG.cities[this.cityIndex + 1]?.name || 'Eastwood';
    this._emitUI(true);

    // Hold briefly to show the satisfying rubber-stamp animation on the ticket before pulling the ride in!
    window.setTimeout(() => {
      if (this._disposed) return;
      this.ticketStamped = false;
      this.sound.playChestOpen();
      if (city.stationPos) {
        const veh = this._activeTransport();
        const sp = city.stationPos;
        this.player.x = sp.x - 1.8;
        this.player.z = sp.z + 0.3;
        this.player.y = 0.85;
        this.player.yaw = -Math.PI / 2;
        this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
        this.jeetuRig.root.rotation.y = this.player.yaw;

        veh.startArrival(sp);
        this.doorAlreadyOpen = false;
        this.arrivalOnlyMode = true;
        this.state = GAME_STATES.TRAIN_BOARDING;
        this.boardingStage = 'arriving';
        this.boardingTimer = 0;
        this.boardingWalkPhase = 'approach';
        this.sound.playTrainHorn();
        if (!isBus) this.sound.startTrainChug();
        this._snapCameraNextFrame = true;
        this._showToast(
          isBus
            ? `Ticket confirmed for ${nextName}! AC Express Bus arriving from West Pass...`
            : `Ticket confirmed for ${nextName}! BDAY EXP arriving from West Tunnel...`,
          3.4
        );
      } else {
        this.state = GAME_STATES.PLAYING;
      }
      this._saveProgress();
      this._emitUI(true);
    }, 620);
  }

  closeTicketCounter() {
    this.sound.playClick();
    if (this.state === GAME_STATES.TICKET_COUNTER) {
      this.state = GAME_STATES.PLAYING;
      this._emitUI(true);
    }
  }

  setSarovarMode(mode) {
    this.sound.unlock();
    this.sound.playClick();
    this.sarovarMode = mode === 'feed' ? 'feed' : 'watch';
    if (this.sarovarMode === 'feed') {
      this.tossSarovarBread();
    }
    this._emitUI(true);
  }

  tossSarovarBread() {
    this.sound.unlock();
    if (this.state !== GAME_STATES.SAROVAR_FISH) return;
    this.cityBuilder.tossBreadCrumb(4);
    const pc = this.sarovarPondCenter || { x: 0, z: 23.6 };
    for (let i = 0; i < 3; i++) {
      this.livingWorld.spawnWaterRipple(
        pc.x + (Math.random() - 0.5) * 3.8,
        0.16,
        pc.z + (Math.random() - 0.5) * 3.2,
        1.5
      );
    }
    this.sound.playCupcake();
    this.breadCooldown = 2.1;
    this._emitUI(true);
  }

  closeStickyNote() {
    this.sound.playClick();
    this.activeNote = null;
    this._saveProgress();
    this._emitUI(true);
  }

  openPhotoMode() {
    this.sound.unlock();
    if (this.state !== GAME_STATES.PLAYING || this.paused) return;
    this.sound.playClick();
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    // Frame front-angle selfie showing Jeetu + nearby landmark (and cow if nearby)
    this.camYaw = this.player.yaw + 0.35;
    this.camPitch = 0.2;
    this.camDist = 6.2;
    this.state = GAME_STATES.PHOTO_MODE;
    this._snapCameraNextFrame = true;
    this._emitUI(true);
  }

  closePhotoMode() {
    this.sound.playClick();
    if (this.state === GAME_STATES.PHOTO_MODE) {
      this.state = GAME_STATES.PLAYING;
      this.camDist = 11.5;
      this.camPitch = 0.34;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
    }
  }

  captureLandmarkPhoto() {
    this.sound.unlock();
    if (this.state !== GAME_STATES.PHOTO_MODE) return;
    this.sound.playCameraShutter();
    this.photoFlash = 1.0;

    // Render cleanly one frame right before reading pixels
    this.renderer.render(this.scene, this.camera);
    let dataUrl = '';
    try {
      dataUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.82);
    } catch {
      dataUrl = '';
    }

    const city = this._currentCity();
    // Pick the closest landmark for a personal caption!
    let bestLm = city.name;
    let bestD = Infinity;
    for (const lm of city.landmarks || []) {
      const d = Math.hypot(this.player.x - lm.x, this.player.z - (lm.z || 0));
      if (d < bestD) {
        bestD = d;
        bestLm = lm.name || city.name;
      }
    }

    if (dataUrl) {
      this.capturedPhotos.push({
        id: `snap_${Date.now()}`,
        title: bestLm,
        city: city.name,
        caption: `Snapped with ${this.cow.joined ? 'Jeetu the Cow' : 'birthday vibes'} in ${city.name}!`,
        image: dataUrl,
        rotate: (Math.random() - 0.5) * 6,
        isCustom: true,
      });
      this._saveProgress();
      this._showToast(`Saved "${bestLm}" to your Birthday Scrapbook!`, 2.6);
    }
    this._emitUI(true);
  }

  leaveSpecialScene() {
    this.sound.playClick();
    if (this.state === GAME_STATES.PHOTO_MODE) {
      this.closePhotoMode();
      return;
    }
    if (this.state === GAME_STATES.PARK_RIDE) {
      const lm = this.activeParkLandmark;
      if (lm) {
        const ry = lm.rotY || 0;
        const ex = lm.x + 5.2 * Math.sin(ry);
        const ez = (lm.z || 0) + 5.2 * Math.cos(ry);
        this.player.x = ex;
        this.player.z = ez;
        this.player.y = this._groundHeightAt(ex, ez);
        this.player.yaw = ry;
        this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
        this.jeetuRig.root.rotation.y = this.player.yaw;
      }
      this.jeetuRig.animate(this._elapsed, 0, true, false, 'normal');
      this.activeParkLandmark = null;
      this.state = GAME_STATES.PLAYING;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
      return;
    }
    if (this.state === GAME_STATES.SAROVAR_FISH) {
      this.player.x = 0;
      this.player.z = 16.5;
      this.player.y = this._groundHeightAt(0, 16.5);
      this.player.yaw = Math.PI;
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = this.player.yaw;
      this.jeetuRig.animate(this._elapsed, 0, true, false, 'normal');
      this.sarovarMode = 'choose';
      this.state = GAME_STATES.PLAYING;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
    } else if (this.state === GAME_STATES.TEMPLE_PRAYER) {
      const lm = this.activeTempleLandmark;
      if (lm) {
        const ry = lm.rotY || 0;
        const ex = lm.x + 5.8 * Math.sin(ry);
        const ez = (lm.z || 0) + 5.8 * Math.cos(ry);
        this.player.x = ex;
        this.player.z = ez;
        this.player.y = this._groundHeightAt(ex, ez);
        this.player.yaw = ry;
        this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
        this.jeetuRig.root.rotation.y = this.player.yaw;
      }
      this.jeetuRig.animate(this._elapsed, 0, true, false, 'normal');
      this.activeTempleLandmark = null;
      this.state = GAME_STATES.PLAYING;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
    }
  }

  _beginAutomaticTrainBoarding() {
    const city = this._currentCity();
    const sp = city.stationPos || { x: 10, z: -30 };
    const veh = this._activeTransport();
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    this.state = GAME_STATES.TRAIN_BOARDING;
    this.arrivalOnlyMode = false;
    this.boardingTimer = 0;
    this.boardingWalkPhase = 'approach';
    this.boardingHornSecondDone = false;

    if (!veh.group.visible || veh.phase === 'hidden') {
      this.doorAlreadyOpen = false;
      this.sound.playTrainHorn();
      if (!this._isBusCity()) this.sound.startTrainChug();
      veh.startArrival(sp);
      this.boardingStage = 'arriving';
    } else if (this.doorAlreadyOpen) {
      this.boardingDoor = veh.getDoorWorldPos();
      this.boardingStage = 'walk_in';
      this.sound.playClick();
    } else {
      this.boardingDoor = veh.getDoorWorldPos();
      this.boardingStage = 'door_open';
      this.sound.playClick();
    }
    this._snapCameraNextFrame = true;
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  _computeGuideTarget() {
    const city = this._currentCity();
    if (!city) return null;

    if (city.id === 'eastwood') {
      const gz = city.finaleGazebo || { x: 26, z: 0 };
      return { x: gz.x, z: gz.z, label: 'Birthday Gazebo' };
    }

    const sp = city.stationPos;
    const isBus = city.transportType === 'bus';
    const counterTarget = sp ? { x: sp.x - 1.8, z: sp.z + 0.9, label: isBus ? 'Bus Ticket Counter' : 'Ticket Counter' } : null;
    const doorTarget = sp
      ? { x: isBus ? sp.x + 2.85 : sp.x + 0.02, z: sp.z - 3.65, label: isBus ? 'AC Express Bus Door' : 'Coach B1 Door' }
      : null;

    if (this.hasTicket && doorTarget) return doorTarget;
    if (this.guideOverride === 'counter' && counterTarget) return counterTarget;

    // 1. Closest unopened treasure chest
    let closestChest = null;
    let bestDist = Infinity;
    for (const ch of this.cityEntities.chests) {
      if (ch.opened) continue;
      const d = Math.hypot(this.player.x - ch.data.x, this.player.z - (ch.data.z || 0));
      if (d < bestDist) {
        bestDist = d;
        closestChest = ch;
      }
    }
    if (closestChest) {
      return {
        x: closestChest.data.x,
        z: closestChest.data.z || 0,
        label: `Chest · ${closestChest.data.reward}`,
      };
    }

    // 2. Next un-talked story NPC
    for (const npc of city.npcs || []) {
      if (!this.interactedIds.has(npc.id)) {
        return {
          x: npc.x,
          z: npc.z || 0,
          label: npc.isCow ? 'Cute Cow' : npc.name,
        };
      }
    }

    // 3. Railway Station Ticket Counter
    return counterTarget;
  }

  advanceDialogue() {
    this.sound.unlock();
    this.sound.playClick();
    if (!this.dialogue) return;
    if (this.dialogue.index < this.dialogue.lines.length - 1) {
      this.dialogue.index++;
      this._emitUI(true);
      return;
    }

    const finishedNpc = this.activeNpc;
    this.dialogue = null;
    this.activeNpc = null;
    if (finishedNpc) this.interactedIds.add(finishedNpc.id);

    if (finishedNpc?.triggersRageCutscene && !this.cow.joined) {
      this.state = GAME_STATES.COW_RAGE_CUTSCENE;
      this.rageTimer = 3.5;
      this.camShake = 0.45;
      this.jeetuRig.setAngry(true, 0);
      this.sound.playKettleRage();
      this.sound.startShiver();
    } else {
      this.state = GAME_STATES.PLAYING;
    }
    this._emitUI(true);
  }

  popExcuseBubble(id) {
    this.sound.unlock();
    if (this.state !== GAME_STATES.FINALE_EXCUSES) return;
    if (this.excusesPopped.includes(id)) return;
    const bubble = STORY_CONFIG.excuseBubbles.find((b) => b.id === id);
    if (!bubble) return;
    this.excusesPopped.push(id);
    this.excuseReply = bubble.reply;
    this.sound.playBubblePop();
    this._spawnBurst((id - 3) * 1.4, 2.8, 0, 0x3b82a6, 12);
    if (this.excusesPopped.length >= STORY_CONFIG.excuseBubbles.length) {
      this.sound.stopShiver();
      this.state = advanceFinaleFlow(this.state);
      this.hugTimer = 4.2;
      this.sound.playBirthdayMelody();
    }
    this._emitUI(true);
  }

  advanceBlowCandles(amount = 0.35) {
    this.sound.unlock();
    if (this.state !== GAME_STATES.FINALE_CAKE_BLOW) return;
    this.blowProgress = Math.min(1, this.blowProgress + amount);
    this.sound.playBlowCandle();
    if (this.blowProgress >= 1) {
      this.finale.blowOutCandles();
      this.state = advanceFinaleFlow(this.state);
      this._showToast('Candles out! Now swipe or click to cut the cake!', 2.6);
    }
    this._emitUI(true);
  }

  sliceBirthdayCake() {
    this.sound.unlock();
    if (this.state !== GAME_STATES.FINALE_CAKE_CUT || this.cutComplete) return;
    this.cutComplete = true;
    this.finale.sliceCake();
    this.sound.playCakeSlice();
    this.sound.playFirework();
    this.sound.playBirthdayMelody();
    window.setTimeout(() => {
      if (this._disposed) return;
      this.state = advanceFinaleFlow(this.state);
      this._emitUI(true);
    }, 2100);
    this._emitUI(true);
  }

  restartGame() {
    this.sound.unlock();
    this.sound.stopTrainChug();
    this.sound.stopShiver();
    this.hearts = this.maxHearts;
    this.cupcakes = 0;
    this.chestsOpened = 0;
    this.treasures = [];
    this.interactedIds.clear();
    this.unlockedChestIds.clear();
    this.collectedNoteIds.clear();
    this.activeNote = null;
    this.activeBuff = null;
    this.eatTimer = 0;
    this.giftsCollected = [];
    this.activeGift = null;
    this.giftHoldTimer = 0;
    this.jeetuRig.setGiftDish(null);
    this.activeParkLandmark = null;
    this.cow.joined = false;
    this.excusesPopped = [];
    this.excuseReply = '';
    this.blowProgress = 0;
    this.cutComplete = false;
    this.mapPeek = false;
    this.hasTicket = false;
    this.guideOverride = null;
    this.boardingStage = 'idle';
    this.arrivalOnlyMode = false;
    this.doorAlreadyOpen = false;
    this.mapScene.resetFog();
    this.loadCity(0);
    this.state = GAME_STATES.TITLE;
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      this.renderer.setSize(w, h, false);
      const aspect = Math.max(1, w) / Math.max(1, h);
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.mapCamera.aspect = aspect;
      this.mapCamera.updateProjectionMatrix();
    };

    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.w = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keys.s = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.a = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.d = true;
      if (e.repeat) return;
      if (e.code === 'Space') this.triggerJump();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX' || e.code === 'KeyK') this.triggerDash();
      if (e.code === 'KeyE' || e.code === 'Enter') {
        if (this.state === GAME_STATES.DIALOGUE) {
          if (this.activeGift) this.acceptShopGift();
          else this.advanceDialogue();
        } else if (this.state === GAME_STATES.INTRO_STORYBOOK) this.nextIntroPage();
        else this.triggerInteract();
      }
      if (e.code === 'KeyM') this.toggleMapPeek();
      if (e.code === 'KeyC' && this.state === GAME_STATES.PLAYING) this.callCow();
      if (e.code === 'KeyP') {
        if (this.state === GAME_STATES.PHOTO_MODE) this.closePhotoMode();
        else this.openPhotoMode();
      }
      if (
        e.code === 'Escape' &&
        (this.state === GAME_STATES.SAROVAR_FISH ||
          this.state === GAME_STATES.TEMPLE_PRAYER ||
          this.state === GAME_STATES.PARK_RIDE ||
          this.state === GAME_STATES.PHOTO_MODE)
      ) {
        this.leaveSpecialScene();
      } else if (e.code === 'Escape' && this.activeNote) {
        this.closeStickyNote();
      }
    };

    this._onKeyUp = (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.w = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keys.s = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.a = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.d = false;
    };

    // Free 3D Third-Person Camera Orbit on drag (canvas)
    this._onPtrDown = (e) => {
      if (this._isMapActive()) return;
      if (
        this.state === GAME_STATES.PLAYING ||
        this.state === GAME_STATES.SAROVAR_FISH ||
        this.state === GAME_STATES.PARK_RIDE ||
        this.state === GAME_STATES.PHOTO_MODE
      ) {
        this.draggingOrbit = true;
        this._camFollowVel = 0;
        this.lastPtr.x = e.clientX;
        this.lastPtr.y = e.clientY;
      }
    };
    this._onPtrMove = (e) => {
      if (this._isMapActive()) {
        const now = performance.now();
        if (now - this._lastMapRaycast > 50) {
          this._lastMapRaycast = now;
          const rect = this.canvas.getBoundingClientRect();
          this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.pointerNdc, this.mapCamera);
          const hits = this.raycaster.intersectObjects(this.mapScene.pickMeshes, false);
          const hitId = hits.length > 0 ? hits[0].object.userData.cityId : null;
          this.mapScene.setHoveredCity(hitId);
          this.canvas.style.cursor = hitId ? 'pointer' : 'grab';
        }
        return;
      }
      if (!this.draggingOrbit) return;
      const dx = e.clientX - this.lastPtr.x;
      const dy = e.clientY - this.lastPtr.y;
      this.lastPtr.x = e.clientX;
      this.lastPtr.y = e.clientY;
      this.camYaw -= dx * 0.0065;
      this.camPitch = Math.max(0.14, Math.min(1.18, this.camPitch + dy * 0.0055));
      this._lastManualOrbitTime = this._elapsed;
    };
    this._onPtrUp = () => {
      this.draggingOrbit = false;
    };
    this._onWheel = (e) => {
      if (this._isMapActive()) return; // OrbitControls handles map zoom!
      this.camDist = Math.max(5.5, Math.min(22, this.camDist + e.deltaY * 0.012));
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointerdown', this._onPtrDown);
    window.addEventListener('pointermove', this._onPtrMove);
    window.addEventListener('pointerup', this._onPtrUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: true });
  }

  _updateGameplay(dt, t) {
    const city = this._currentCity();
    const b = city.bounds || { minX: -36, maxX: 52, minZ: -32, maxZ: 28 };
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }

    // Camera-relative 360° input vector!
    let inRight = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0) + this.joy.x;
    let inFwd = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0) - this.joy.y;
    const mag = Math.hypot(inRight, inFwd);
    if (mag > 1) {
      inRight /= mag;
      inFwd /= mag;
    }

    // Forward direction projected on XZ plane from current camera orbit yaw
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    if (this.activeBuff) {
      this.activeBuff.timer -= dt;
      if (this.activeBuff.timer <= 0) this.activeBuff = null;
    }
    if (this.eatTimer > 0) this.eatTimer = Math.max(0, this.eatTimer - dt);
    if (this.giftHoldTimer > 0) {
      this.giftHoldTimer = Math.max(0, this.giftHoldTimer - dt);
      if (this.giftHoldTimer <= 0) this.jeetuRig.setGiftDish(null);
    }
    if (this.photoFlash > 0) this.photoFlash = Math.max(0, this.photoFlash - dt * 2.8);
    if (this._birdScatterCooldown > 0) this._birdScatterCooldown = Math.max(0, this._birdScatterCooldown - dt);

    const speedBuff = this.activeBuff && (this.activeBuff.type === 'speed' || this.activeBuff.type === 'both') ? 1.38 : 1.0;
    let worldDX = fwdX * inFwd + rightX * inRight;
    let worldDZ = fwdZ * inFwd + rightZ * inRight;
    let targetSpeed = 10.6 * speedBuff;
    const isMovingInput = Math.hypot(worldDX, worldDZ) > 0.08;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      targetSpeed = 21.0 * speedBuff;
      worldDX = Math.sin(this.player.yaw);
      worldDZ = Math.cos(this.player.yaw);
    } else if (isMovingInput) {
      const desiredYaw = Math.atan2(worldDX, worldDZ);
      let diff = desiredYaw - this.player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.yaw += diff * Math.min(1, dt * 11);

      // Gentle, damped smart camera follow while steering (free 360° orbit when idle!).
      // Uses a deadzone, backward-step guard, and capped angular velocity so it never whips around.
      const backingTowardLens = inFwd < -0.55 && Math.abs(inRight) < 0.28;
      if (!this.draggingOrbit && !backingTowardLens && this._elapsed - this._lastManualOrbitTime > 1.35) {
        const targetCamYaw = this.player.yaw + Math.PI;
        let dCam = targetCamYaw - this.camYaw;
        while (dCam > Math.PI) dCam -= Math.PI * 2;
        while (dCam < -Math.PI) dCam += Math.PI * 2;

        const absDiff = Math.abs(dCam);
        const deadzone = 0.14; // ~8 deg comfort zone so micro-inputs don't twitch camera
        const sens = Math.max(0.2, Math.min(1.8, this.settings.camFollowSens ?? 1.0));
        let desiredVel = 0;
        if (absDiff > deadzone) {
          const scaled = (absDiff - deadzone) * 0.72 * sens;
          const maxTurnSpeed = 0.85 * sens;
          desiredVel = Math.sign(dCam) * Math.min(maxTurnSpeed, scaled);
        }
        this._camFollowVel += (desiredVel - this._camFollowVel) * Math.min(1, dt * 3.0);
        this.camYaw += this._camFollowVel * dt;
      } else {
        this._camFollowVel *= Math.max(0, 1 - dt * 5.0);
      }
    } else {
      // Smoothly coast any residual camera follow velocity to rest when controller is idle
      this._camFollowVel *= Math.max(0, 1 - dt * 4.5);
      if (Math.abs(this._camFollowVel) > 0.002 && !this.draggingOrbit) {
        this.camYaw += this._camFollowVel * dt;
      }
    }

    // Realistic rigid-body acceleration, momentum & surface-specific ground friction!
    const friction = this.player.grounded ? this._surfaceFrictionAt(this.player.x, this.player.z) : 2.6;
    const desVX = isMovingInput || this.dashTimer > 0 ? worldDX * targetSpeed : 0;
    const desVZ = isMovingInput || this.dashTimer > 0 ? worldDZ * targetSpeed : 0;
    const blend = Math.min(1, dt * friction);
    this.player.vx += (desVX - this.player.vx) * blend;
    this.player.vz += (desVZ - this.player.vz) * blend;

    let nx = this.player.x + this.player.vx * dt;
    let nz = this.player.z + this.player.vz * dt;
    const bounded = this._enforceTownBounds(nx, nz, city);
    nx = bounded.x;
    nz = bounded.z;
    if (bounded.hit) {
      const vn = this.player.vx * bounded.nx + this.player.vz * bounded.nz;
      if (vn < 0) {
        this.player.vx -= vn * 1.15 * bounded.nx;
        this.player.vz -= vn * 1.15 * bounded.nz;
      }
    }

    const resolved = this._resolveColliders(nx, nz, 0.65);
    this.player.x = resolved.x;
    this.player.z = resolved.z;
    if (resolved.hit) {
      // Elastic velocity reflection + tangential sliding along solid walls/trees/fountains!
      const vn = this.player.vx * resolved.nx + this.player.vz * resolved.nz;
      if (vn < 0) {
        const rest = this.dashTimer > 0 ? 0.28 : 0.08;
        this.player.vx -= (1 + rest) * vn * resolved.nx;
        this.player.vz -= (1 + rest) * vn * resolved.nz;
      }
    }

    // Ground height, gravity, jump impulse & landing dust physics
    const groundY = this._groundHeightAt(this.player.x, this.player.z);
    const wasGrounded = this.player.grounded;
    const prevVY = this.player.vy;
    this.player.vy -= 32 * dt;
    this.player.y += this.player.vy * dt;
    if (this.player.y <= groundY) {
      this.player.y = groundY;
      if (!wasGrounded && prevVY < -7.5) {
        this._spawnBurst(this.player.x, groundY + 0.12, this.player.z, 0xd4c8b4, 5);
      }
      this.player.vy = 0;
      this.player.grounded = true;
      this.player.jumpsLeft = 2;
    }

    if (this.petTimer > 0) this.petTimer = Math.max(0, this.petTimer - dt);
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    this.jeetuRig.root.visible = this.invulnTimer <= 0 || Math.floor(t * 16) % 2 === 0;
    const horizSpeed = Math.hypot(this.player.vx, this.player.vz);
    const isMoving = horizSpeed > 0.6;
    const jeetuPose =
      !isMoving && this.petTimer > 0
        ? 'pet'
        : this.eatTimer > 0
        ? 'eat_sip'
        : this.giftHoldTimer > 0
        ? 'gift_hold'
        : 'normal';
    this.jeetuRig.animate(t, horizSpeed, this.player.grounded, false, jeetuPose);

    // Surface-aware footsteps & soft run/dash dust puffs!
    if (this.player.grounded && isMoving) {
      this._stepAccum += dt * (this.dashTimer > 0 ? 5.2 : 2.3 + horizSpeed * 0.14);
      if (this._stepAccum >= 1.0) {
        this._stepAccum -= 1.0;
        const rCenter = Math.hypot(this.player.x, this.player.z);
        const surf = rCenter <= 13.85 || (rCenter >= 15.2 && rCenter <= 22.8) ? 'stone' : 'grass';
        const nearSar = city.id === 'betma' && Math.hypot(this.player.x, this.player.z - 23.6) < 8.5;
        this.sound.playFootstep(nearSar ? 'marble' : surf);
      }
      if (this.dashTimer > 0 || horizSpeed > 9.0) {
        this._dustAccum += dt;
        if (this._dustAccum > 0.085) {
          this._dustAccum = 0;
          this.livingWorld.spawnDustPuff(this.player.x, this.player.y, this.player.z, this.dashTimer > 0 ? 3 : 1);
        }
      }
    } else {
      this._stepAccum = 0.25;
    }

    // Periodic concentric ripples on central fountain & Betma Gurudwara Sarovar
    this._rippleAccum += dt;
    if (this._rippleAccum > 0.85) {
      this._rippleAccum = 0;
      const fa = Math.random() * Math.PI * 2;
      const fr = 1.2 + Math.random() * 1.6;
      this.livingWorld.spawnWaterRipple(Math.cos(fa) * fr, 0.72, Math.sin(fa) * fr, 0.85);
      if (city.id === 'betma') {
        this.livingWorld.spawnWaterRipple(
          (Math.random() - 0.5) * 6.0,
          0.16,
          23.6 + (Math.random() - 0.5) * 5.6,
          1.25
        );
      }
    }

    // Update Living World (villagers, scattering pigeons, steam, petals, fireflies, sticky notes, ripples)
    this.livingWorld.update(t, dt, this.player, this.dashTimer > 0, () => {
      if (this._birdScatterCooldown <= 0) {
        this._birdScatterCooldown = 1.6;
        this.sound.playBirdScatter();
      }
    });

    // Proximity ambience context (water near Sarovar, park chimes near Children's Park)
    const nearWater = city.id === 'betma' && Math.hypot(this.player.x, this.player.z - 23.6) < 12;
    const nearPark = (city.landmarks || []).some(
      (lm) => lm.type === 'childrens_park' && Math.hypot(this.player.x - lm.x, this.player.z - (lm.z || 0)) < 12
    );
    this.sound.setAmbienceContext({ nearWater, nearPark });

    // STRICT Companion Cow physics in true 3D (X, Z) — NEVER jumps, NEVER drags Jeetu!
    this.cowCallCooldown = Math.max(0, this.cowCallCooldown - dt);
    if (this.cowCallTimer > 0) this.cowCallTimer = Math.max(0, this.cowCallTimer - dt);
    if (this.cow.joined && this.cityEntities.cowActor) {
      if (this.cowCallTimer > 0 && this.cow.stampedeTimer <= 0) {
        const dx = this.player.x - this.cow.x;
        const dz = this.player.z - this.cow.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 3.5) {
          const rush = Math.min(dist - 3.0, 12.6 * dt);
          this.cow.x += (dx / dist) * rush;
          this.cow.z += (dz / dist) * rush;
          this.cow.yaw = Math.atan2(dx, dz);
          this.cow.speed = rush / Math.max(dt, 0.001);
          this.livingWorld.spawnDustPuff(this.cow.x, 0, this.cow.z, 1);
        } else {
          this.cowCallTimer = 0;
          this.cow.speed *= 0.6;
        }
      } else {
        updateCowCompanion(this.cow, this.player, city, dt);
      }
      const cwB = this._enforceTownBounds(this.cow.x, this.cow.z, city);
      const cwRes = this._resolveColliders(cwB.x, cwB.z, 0.9);
      this.cow.x = cwRes.x;
      this.cow.z = cwRes.z;
      this.cowIdleTime = this.cow.speed < 0.85 ? this.cowIdleTime + dt : 0;
      this.cityEntities.cowActor.root.position.set(this.cow.x, 0, this.cow.z);
      this.cityEntities.cowActor.root.rotation.y = this.cow.yaw;
      this.cityEntities.cowActor.animate(t, this.cow.speed, this.cow.headTiltAngle, this.cow.stampedeTimer > 0, this.cowIdleTime);
      if (this.cow.stampedeTimer > 0) {
        this.livingWorld.spawnDustPuff(this.cow.x, 0, this.cow.z, 2);
      }
      // Warm rhythmic brass cowbell sound whenever the cow walks or stampedes!
      if (this.cow.speed > 1.35) {
        const pace = this.cow.stampedeTimer > 0 ? 3.8 : Math.min(2.4, 0.8 + this.cow.speed * 0.14);
        this._cowBellAccum += dt * pace;
        if (this._cowBellAccum >= 1.0) {
          this._cowBellAccum -= 1.0;
          this.sound.playCowBell(this.cow.stampedeTimer > 0 ? 1.0 : 0.62);
        }
      } else {
        this._cowBellAccum = 0.2;
      }
    } else if (this.cityEntities.cowActor && city.id === 'betma') {
      this.cowIdleTime += dt;
      this.cityEntities.cowActor.animate(t, 0, 0, false, this.cowIdleTime);
    }

    // Enforce minimum physical spacing between Jeetu, Cow, and NPCs so nobody overlaps!
    this._enforceCharacterSpacing(city);

    // NPCs cheerfully wave & gently turn toward Jeetu when she walks near!
    this.cityEntities.npcs.forEach((n) => {
      const nz = n.data.z || 0;
      const ndx = this.player.x - n.data.x;
      const ndz = this.player.z - nz;
      const ndist = Math.hypot(ndx, ndz);
      const isNear = ndist < 7.2;
      if (n.rig.setWaving) n.rig.setWaving(isNear);
      if (isNear && ndist > 0.4) {
        const desiredYaw = Math.atan2(ndx, ndz);
        let diff = desiredYaw - n.rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.rig.root.rotation.y += diff * Math.min(1, dt * 4.5);
      }
      n.rig.animate(t);
    });

    // Hazards (TNT crates only)
    for (const h of this.cityEntities.hazards) {
      h.rig.animate(t);

      if (this.invulnTimer <= 0 && this.dashTimer <= 0) {
        const hitDist = Math.hypot(this.player.x - h.x, this.player.z - h.z);
        if (hitDist < 1.25 && this.player.y < 1.15) {
          this.hearts = Math.max(0, this.hearts - 1);
          this.invulnTimer = 1.6;
          this.camShake = 0.42;
          this.player.vy = 10.0;
          this.player.x -= Math.sin(this.player.yaw) * 2.2;
          this.player.z -= Math.cos(this.player.yaw) * 2.2;
          this.sound.playHurt();
          this._spawnBurst(h.x, 1.0, h.z, 0xb91c1c, 12);
          if (this.hearts <= 0) {
            this._showToast(`Ouch! Restoring hearts in ${city.name}...`, 2.6);
            this.hearts = this.maxHearts;
            this.player.x = city.spawn.x;
            this.player.z = city.spawn.z;
          }
          this._emitUI(true);
        }
      }
    }

    // Treasure Chests
    for (const ch of this.cityEntities.chests) {
      if (!ch.opened) {
        const pDist = Math.hypot(this.player.x - ch.data.x, this.player.z - (ch.data.z || 0));
        const cDist = Math.hypot(this.cow.x - ch.data.x, this.cow.z - (ch.data.z || 0));
        const smash = (this.dashTimer > 0 && pDist < 2.2) || (this.cow.joined && this.cow.stampedeTimer > 0 && cDist < 2.6);
        if (smash || (pDist < 1.5 && this.player.y < 1.0)) {
          ch.opened = true;
          this.chestsOpened++;
          this.cupcakes += ch.data.bonusCupcakes || 3;
          this.treasures.push(ch.data.reward);
          this.unlockedChestIds.add(ch.data.id);
          this.jeetuRig.setAccessories(this.unlockedChestIds);
          if (this.cityEntities.cowActor) {
            this.cityEntities.cowActor.setAccessories(this.unlockedChestIds);
          }
          this.sound.playChestOpen();
          this._spawnBurst(ch.data.x, 1.2, ch.data.z || 0, 0xd9b120, 16);
          this._showToast(`Equipped: ${ch.data.reward}! (+${ch.data.bonusCupcakes} Cupcakes)`, 3.0);
          this._saveProgress();
          this._emitUI(true);
        }
      } else if (ch.openProgress < 1) {
        ch.openProgress = Math.min(1, ch.openProgress + dt * 2.2);
        ch.rig.updateOpen(ch.openProgress);
      }
    }

    // Cupcakes
    for (const cp of this.cityEntities.cupcakes) {
      if (cp.collected) continue;
      cp.mesh.position.y = 1.3 + Math.sin(t * 3.2 + cp.x) * 0.2;
      cp.mesh.rotation.y = t * 2.0;
      if (Math.hypot(this.player.x - cp.x, this.player.z - cp.z) < 1.4 && Math.abs(this.player.y - 0.8) < 1.9) {
        cp.collected = true;
        cp.mesh.visible = false;
        this.cupcakes++;
        this.sound.playCupcake();
        this._spawnBurst(cp.x, 1.4, cp.z, 0xdf8ea0, 8);
      }
    }

    // Eastwood Village Gazebo trigger
    if (city.id === 'eastwood') {
      const gz = city.finaleGazebo || { x: 26, z: 0 };
      if (Math.hypot(this.player.x - gz.x, this.player.z - gz.z) < 6.4) {
        this.state = GAME_STATES.FINALE_EXCUSES;
        this.keys = { w: false, s: false, a: false, d: false };
        this.joy = { x: 0, y: 0 };
        this.sound.startShiver();
        this._emitUI(true);
      }
    }

    // Smooth 3rd-person orbit camera with fine height-aware ray-march collision so it NEVER enters buildings!
    const sinP = Math.sin(this.camPitch);
    const cosP = Math.cos(this.camPitch);
    const offX = Math.sin(this.camYaw) * cosP;
    const offY = sinP;
    const offZ = Math.cos(this.camYaw) * cosP;

    const originX = this.player.x;
    const originY = this.player.y + 1.85;
    const originZ = this.player.z;
    const desiredX = originX + offX * this.camDist;
    const desiredY = Math.max(1.8, this.player.y + 2.0 + offY * this.camDist);
    const desiredZ = originZ + offZ * this.camDist;

    const safeCam = this._resolveCameraCollision(originX, originY, originZ, desiredX, desiredY, desiredZ, 0.72);
    this._camTargetPos.set(safeCam.x, safeCam.y, safeCam.z);
    this._camLookAt.set(this.player.x, this.player.y + 1.85, this.player.z);

    // Update Delhi Metro-style floor footsteps guide
    const target = this._computeGuideTarget();
    this.guideLabel = target?.label || '';
    this.footsteps.update(t, this.player, target, (gx, gz) => this._groundHeightAt(gx, gz), true);
  }

  _loop(now) {
    if (this._disposed) return;
    this._rafId = requestAnimationFrame((ts) => this._loop(ts));
    try {
      this._stepFrame(now);
    } catch (err) {
      if (!this._loggedLoopErr) {
        this._loggedLoopErr = true;
        console.error('[GameEngine] Frame error:', err);
      }
    }
  }

  _stepFrame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - (this._lastTime || now)) / 1000));
    this._lastTime = now;
    this._elapsed += dt;
    const t = this._elapsed;

    // 3D India Relief Map rendering (with OrbitControls!)
    if (this._isMapActive()) {
      this.mapScene.updateAmbient(t);
      if (this.state === GAME_STATES.CLOUD_TRANSITION) {
        const done = this.mapScene.updateCloudTransition(dt);
        if (done) {
          this.state = GAME_STATES.PLAYING;
          this._syncMapControlsEnabled();
          this._emitUI(true);
        }
      } else if (this.state === GAME_STATES.MAP_TRAVEL) {
        const done = this.mapScene.updateTravel(dt, t, this.mapCamera);
        if (done) {
          this.sound.stopTrainChug();
          this.loadCity(this.cityIndex + 1);
          this.state = GAME_STATES.PLAYING;
          this._syncMapControlsEnabled();
          this._emitUI(true);
        }
      } else {
        this.mapControls.update();
      }

      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      this.mapLabels = this.mapScene.getProjectedLabels(this.mapCamera, w, h);
      this.renderer.render(this.mapScene.scene, this.mapCamera);

      this._uiSyncAccum += dt;
      if (this._uiSyncAccum > 0.04) {
        this._uiSyncAccum = 0;
        this._emitUI(false);
      }
      return;
    }

    // Open-World 3D City rendering (pass dt for fish steering, bread crumbs, park rides & running kids!)
    this.cityBuilder.update(t, dt, this.player);
    this.finale.update(dt, t, this.state === GAME_STATES.FINALE_HUG);

    if (this.state === GAME_STATES.TITLE || this.state === GAME_STATES.INTRO_STORYBOOK) {
      const a = t * 0.16;
      const safeTitle = this._resolveCameraCollision(0, 2.2, 0, Math.sin(a) * 20.5, 11.2, Math.cos(a) * 20.5, 0.85);
      this._camTargetPos.set(safeTitle.x, Math.max(9.0, safeTitle.y), safeTitle.z);
      this._camLookAt.set(0, 2.2, 0);
      this.jeetuRig.animate(t, 0, true);
      if (this.cityEntities.cowActor) this.cityEntities.cowActor.animate(t, 0, 0, false);
    } else if (this.state === GAME_STATES.PLAYING && !this.paused) {
      this._updateGameplay(dt, t);
    } else if (this.state === GAME_STATES.DIALOGUE) {
      const currentSpeaker = this.dialogue?.lines?.[this.dialogue.index]?.speaker || '';
      const jeetuTalking = currentSpeaker === 'Jeetu';
      this.jeetuRig.setTalking?.(jeetuTalking, t);
      this.jeetuRig.animate(t, 0, true, false, 'normal');
      this.cityEntities.npcs.forEach((n) => {
        if (n.rig.setOffering) {
          n.rig.setOffering(!!this.activeGift && this.activeNpc?.id === n.data.id);
        }
        if (n.rig.setTalking) {
          n.rig.setTalking(
            (!!this.activeGift && this.activeNpc?.id === n.data.id) ||
              (!jeetuTalking && this.activeNpc?.id === n.data.id)
          );
        }
        if (n.rig.setWaving) n.rig.setWaving(false);
        n.rig.animate(t);
      });
      if (this.cityEntities.cowActor) this.cityEntities.cowActor.animate(t, 0, 0.12, false);

      // Compute true positions (Cow uses dynamic cow state, NPCs use data coords)
      const isCowDlg = !!this.activeNpc?.isCow;
      const tx = isCowDlg ? this.cow.x : (this.activeNpc ? this.activeNpc.x : this.player.x + 1);
      const tz = isCowDlg ? this.cow.z : (this.activeNpc ? this.activeNpc.z || 0 : this.player.z);
      const ty = isCowDlg ? 0 : this._groundHeightAt(tx, tz);

      // Turn Jeetu and NPC to cleanly face each other during conversation
      const dx = tx - this.player.x;
      const dz = tz - this.player.z;
      const dist = Math.max(0.2, Math.hypot(dx, dz));
      const dirX = dx / dist;
      const dirZ = dz / dist;
      this.player.yaw = Math.atan2(dirX, dirZ);
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = this.player.yaw;

      if (isCowDlg && this.cityEntities.cowActor) {
        this.cityEntities.cowActor.root.rotation.y = Math.atan2(-dirX, -dirZ);
      } else if (this.activeNpc) {
        const npcEntry = this.cityEntities.npcs.find((n) => n.data.id === this.activeNpc.id);
        if (npcEntry) npcEntry.rig.root.rotation.y = Math.atan2(-dirX, -dirZ);
      }

      // Place side-on conversation camera framing both speakers with collider occlusion safety
      const mx = (this.player.x + tx) * 0.5;
      const mz = (this.player.z + tz) * 0.5;
      const my = Math.max(this.player.y, ty);
      const perpX = -dirZ;
      const perpZ = dirX;
      let side = 1;
      const testDist = this.activeGift
        ? Math.max(3.3, Math.min(4.1, dist * 0.85 + 2.0))
        : Math.max(3.8, Math.min(5.2, dist * 0.95 + 2.5));
      if (
        this._isPointInCollider(mx + perpX * testDist, my + 2.2, mz + perpZ * testDist, 0.72) &&
        !this._isPointInCollider(mx - perpX * testDist, my + 2.2, mz - perpZ * testDist, 0.72)
      ) {
        side = -1;
      }
      const safeDlg = this._resolveCameraCollision(
        mx,
        my + 1.65,
        mz,
        mx + perpX * side * testDist,
        my + (this.activeGift ? 1.95 : 2.2),
        mz + perpZ * side * testDist,
        0.72
      );
      this._camTargetPos.set(safeDlg.x, safeDlg.y, safeDlg.z);
      this._camLookAt.set(mx, my + (this.activeGift ? 1.48 : 1.55), mz);
    } else if (this.state === GAME_STATES.TICKET_COUNTER) {
      this.footsteps.update(t, this.player, null, null, false);
      this.jeetuRig.animate(t, 0, true);
      const sp = this._currentCity().stationPos || { x: 10, z: -30 };
      const counterX = sp.x - 1.8;
      const counterZ = sp.z + 1.7;
      this.player.x = counterX;
      this.player.z = sp.z + 0.3;
      this.player.y = 0.85;
      this.player.yaw = 0; // Face clerk south (+Z)
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = 0;
      // Tight eye/window-level camera showing ONLY Jeetu + Ticket Clerk at the window (no roof!)
      this._camTargetPos.set(counterX + 2.05, 2.22, sp.z - 0.25);
      this._camLookAt.set(counterX - 0.05, 2.28, counterZ);
    } else if (this.state === GAME_STATES.SAROVAR_FISH) {
      this.footsteps.update(t, this.player, null, null, false);
      const pose = this.sarovarMode === 'feed' ? 'sit_feed' : 'sit_watch';
      this.jeetuRig.animate(t, 0, true, false, pose);
      if (this.sarovarMode === 'feed') {
        this.breadCooldown -= dt;
        if (this.breadCooldown <= 0) {
          this.cityBuilder.tossBreadCrumb(3);
          this.breadCooldown = 2.0;
        }
      }
      // Adjustable 3rd-person orbit camera centered between seated Jeetu and the square fish pond!
      const pc = this.sarovarPondCenter || { x: 0, z: 23.6 };
      const pivotX = this.player.x;
      const pivotY = 0.85;
      const pivotZ = (this.player.z + pc.z) * 0.5 - 0.6;
      const sinP = Math.sin(this.camPitch);
      const cosP = Math.cos(this.camPitch);
      const desiredX = pivotX + Math.sin(this.camYaw) * cosP * this.camDist;
      const desiredY = Math.max(1.75, pivotY + sinP * this.camDist);
      const desiredZ = pivotZ + Math.cos(this.camYaw) * cosP * this.camDist;
      const safeSar = this._resolveCameraCollision(pivotX, pivotY + 0.6, pivotZ, desiredX, desiredY, desiredZ, 0.72);
      this._camTargetPos.set(safeSar.x, safeSar.y, safeSar.z);
      this._camLookAt.set(pivotX, pivotY, pivotZ + 0.5);
      this.livingWorld.update(t, dt, null, false, null);
    } else if (this.state === GAME_STATES.PARK_RIDE) {
      this.footsteps.update(t, this.player, null, null, false);
      this.livingWorld.update(t, dt, null, false, null);
      const lm = this.activeParkLandmark || { x: 30, z: 1, rotY: 0 };
      const ry = lm.rotY || 0;
      // Merry-go-round sits at local (0.2, 0.14, -0.3) inside the park!
      const mgrX = lm.x + 0.2 * Math.cos(ry) - 0.3 * Math.sin(ry);
      const mgrZ = (lm.z || 0) - 0.2 * Math.sin(ry) - 0.3 * Math.cos(ry);
      this.parkRideAngle = t * 1.15;
      if (this.parkRideType === 'swing') {
        const sw = Math.sin(t * 2.1) * 0.48;
        this.jeetuRig.root.position.set(mgrX + 2.15, 0.9 + Math.abs(Math.sin(t * 2.1)) * 0.55, mgrZ - 2.7 + Math.sin(sw) * 1.85);
        this.jeetuRig.root.rotation.y = ry;
        this.jeetuRig.animate(t, 0, true, false, 'park_ride');
      } else if (this.parkRideType === 'seesaw') {
        const ss = Math.sin(t * 1.8) * 0.28;
        this.jeetuRig.root.position.set(mgrX - 4.4, 1.05 + Math.sin(ss) * 1.45, mgrZ + 2.5);
        this.jeetuRig.root.rotation.y = Math.PI / 2;
        this.jeetuRig.animate(t, 0, true, false, 'park_ride');
      } else {
        const rSeat = 1.15;
        const sx = mgrX + Math.cos(this.parkRideAngle) * rSeat;
        const sz = mgrZ + Math.sin(this.parkRideAngle) * rSeat;
        this.jeetuRig.root.position.set(sx, 0.56, sz);
        this.jeetuRig.root.rotation.y = Math.atan2(mgrX - sx, mgrZ - sz);
        this.jeetuRig.animate(t, 0, true, false, 'park_ride');
      }
      const sinP = Math.sin(this.camPitch);
      const cosP = Math.cos(this.camPitch);
      const desiredX = mgrX + Math.sin(this.camYaw) * cosP * this.camDist;
      const desiredY = Math.max(2.2, 1.8 + sinP * this.camDist);
      const desiredZ = mgrZ + Math.cos(this.camYaw) * cosP * this.camDist;
      const safePark = this._resolveCameraCollision(mgrX, 1.8, mgrZ, desiredX, desiredY, desiredZ, 0.72);
      this._camTargetPos.set(safePark.x, safePark.y, safePark.z);
      this._camLookAt.set(mgrX, 1.35, mgrZ);
    } else if (this.state === GAME_STATES.PHOTO_MODE) {
      this.footsteps.update(t, this.player, null, null, false);
      if (this.photoFlash > 0) this.photoFlash = Math.max(0, this.photoFlash - dt * 2.8);
      this.jeetuRig.animate(t, 0, true, false, 'photo_pose');
      if (this.cow.joined && this.cityEntities.cowActor) {
        this.cityEntities.cowActor.animate(t, 0, 0.25, false, 0);
      }
      this.livingWorld.update(t, dt, null, false, null);
      const sinP = Math.sin(this.camPitch);
      const cosP = Math.cos(this.camPitch);
      const ox = this.player.x;
      const oy = this.player.y + 1.65;
      const oz = this.player.z;
      const desiredX = ox + Math.sin(this.camYaw) * cosP * this.camDist;
      const desiredY = Math.max(1.2, oy + sinP * this.camDist);
      const desiredZ = oz + Math.cos(this.camYaw) * cosP * this.camDist;
      const safePh = this._resolveCameraCollision(ox, oy, oz, desiredX, desiredY, desiredZ, 0.55);
      this._camTargetPos.set(safePh.x, safePh.y, safePh.z);
      this._camLookAt.set(ox, oy, oz);
    } else if (this.state === GAME_STATES.TEMPLE_PRAYER) {
      this.footsteps.update(t, this.player, null, null, false);
      this.livingWorld.update(t, dt, null, false, null);
      this.jeetuRig.animate(t, 0, true, false, 'pray');
      this.templeBlessingTimer += dt;
      const lm = this.activeTempleLandmark || { x: -29, z: 2, rotY: Math.atan2(29, -2) };
      const ry = lm.rotY || 0;
      const fx = Math.sin(ry);
      const fz = Math.cos(ry);
      const rx = Math.cos(ry);
      const rz = -Math.sin(ry);
      // Gentle marigold / golden blessing petal shower above Jeetu & altar
      if (this.templeBlessingTimer > 0.48) {
        this.templeBlessingTimer = 0;
        this._spawnBurst(
          lm.x + (Math.random() - 0.5) * 2.4,
          4.9,
          (lm.z || 0) + (Math.random() - 0.5) * 1.8,
          Math.random() > 0.5 ? 0xf59e0b : 0xfacc15,
          3
        );
      }
      // Clear centered open-arch shot showing Jeetu praying AND the illuminated Radha Krishna altar!
      this._camTargetPos.set(lm.x + fx * 5.25 + rx * 0.55, 2.85, (lm.z || 0) + fz * 5.25 + rz * 0.55);
      this._camLookAt.set(lm.x - fx * 1.75, 2.75, (lm.z || 0) - fz * 1.75);
    } else if (this.state === GAME_STATES.COW_RAGE_CUTSCENE) {
      this.rageTimer -= dt;
      this.camShake = 0.22;
      this.jeetuRig.setAngry(true, t);
      const safeRage = this._resolveCameraCollision(
        this.player.x,
        2.0,
        this.player.z,
        this.player.x + Math.sin(this.player.yaw) * 4.8,
        2.7,
        this.player.z + Math.cos(this.player.yaw) * 4.8,
        0.72
      );
      this._camTargetPos.set(safeRage.x, safeRage.y, safeRage.z);
      this._camLookAt.set(this.player.x, 2.0, this.player.z);
      if (this.rageTimer <= 0) {
        this.sound.stopShiver();
        this.jeetuRig.setAngry(false, t);
        this.cow.joined = true;
        this.cow.speed = 0;
        // Guarantee comfortable separation on join so the cow NEVER drags or pushes Jeetu
        const dx = this.cow.x - this.player.x;
        const dz = this.cow.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.2) {
          const nx = dist > 1e-4 ? dx / dist : 1;
          const nz = dist > 1e-4 ? dz / dist : 0;
          const adj = this._resolveColliders(this.player.x + nx * 3.4, this.player.z + nz * 3.4, 0.9);
          this.cow.x = adj.x;
          this.cow.z = adj.z;
          if (this.cityEntities.cowActor) {
            this.cityEntities.cowActor.root.position.set(this.cow.x, 0, this.cow.z);
          }
        }
        if (this.cityEntities.cowActor) {
          this.cityEntities.cowActor.setHeadband(true);
          this.cityEntities.cowActor.setHeadbandColor(this.wardrobe.cowBandColor);
        }
        this.sound.playCowBell(0.95);
        this._saveProgress();
        this.state = GAME_STATES.PLAYING;
        this._showToast('Jeetu the Cow tied on her headband & joined your squad!', 3.6);
        this._emitUI(true);
      }
    } else if (this.state === GAME_STATES.TRAIN_BOARDING) {
      this.footsteps.update(t, this.player, null, null, false);
      const isBus = this._isBusCity();
      const veh = this._activeTransport();
      const sp = this._currentCity().stationPos || { x: 10, z: -30 };
      const res = veh.update(dt, t);
      this.boardingTimer += dt;

      if (this.boardingStage === 'arriving') {
        // Stand cleanly on north edge of Platform 1 looking west toward the mountain tunnel portal
        const camX = isBus ? sp.x + 12.2 : sp.x + 17.5;
        const camY = isBus ? 3.15 : 3.3;
        const camZ = isBus ? sp.z - 2.9 : sp.z - 2.7;
        const lookX = isBus
          ? Math.min(sp.x + 3.0, Math.max(sp.x - 42, veh.group.position.x + 4.0))
          : Math.min(sp.x + 11.5, Math.max(sp.x - 50, veh.group.position.x + 2.5));
        this._camTargetPos.set(camX, camY, camZ);
        this._camLookAt.set(lookX, isBus ? 2.35 : 2.6, sp.z - (isBus ? 6.2 : 6.6));
        if (res.phase === 'boarding') {
          this.boardingDoor = veh.getDoorWorldPos();
          this.boardingStage = 'door_open';
          this.boardingTimer = 0;
          this.boardingWalkPhase = 'approach';
          this.sound.stopTrainChug();
          this._snapCameraNextFrame = true;
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'door_open') {
        const k = Math.min(1, this.boardingTimer / 0.65);
        veh.setDoorOpen(k);
        this.jeetuRig.animate(t, 0, true);
        if (this.cow.joined && this.cityEntities.cowActor) {
          this.cityEntities.cowActor.root.position.set(this.boardingDoor.x - 3.2, 0.85, sp.z - 1.6);
          this.cityEntities.cowActor.animate(t, 0, 0.08, false);
        }
        this._camTargetPos.set(this.boardingDoor.x + 4.4, 3.1, sp.z + 1.8);
        this._camLookAt.set(this.boardingDoor.x - 0.15, 2.05, this.boardingDoor.stepZ);
        if (k >= 1) {
          if (this.arrivalOnlyMode) {
            // Vehicle arrived & opened its door — return control so Jeetu walks over and boards!
            this.arrivalOnlyMode = false;
            this.doorAlreadyOpen = true;
            this.boardingStage = 'idle';
            this.state = GAME_STATES.PLAYING;
            this._showToast(
              isBus
                ? 'AC Express Bus arrived at Bay 1! Follow the footsteps to board.'
                : 'BDAY EXP arrived on Platform 1! Follow the footsteps to Coach B1.',
              3.4
            );
            this._emitUI(true);
          } else {
            this.boardingStage = 'walk_in';
            this.boardingWalkPhase = 'approach';
            this.boardingTimer = 0;
            this._emitUI(true);
          }
        }
      } else if (this.boardingStage === 'walk_in') {
        // Smooth deterministic two-phase walk: approach door on platform -> step into coach
        if (this.boardingWalkPhase === 'approach') {
          const dx = this.boardingDoor.x - this.player.x;
          const dz = this.boardingDoor.z - this.player.z;
          const distPlat = Math.hypot(dx, dz);
          if (distPlat > 0.22 && this.boardingTimer < 2.2) {
            const step = Math.min(distPlat, 5.4 * dt);
            this.player.x += (dx / distPlat) * step;
            this.player.z += (dz / distPlat) * step;
            this.player.y = 0.85;
            this.player.yaw = Math.atan2(dx, dz);
            this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
            this.jeetuRig.root.rotation.y = this.player.yaw;
            this.jeetuRig.animate(t, 5.4, true);
          } else {
            this.boardingWalkPhase = 'enter';
            this.boardingTimer = 0;
          }
        } else {
          const targetZ = this.boardingDoor.stepZ - (isBus ? 0.52 : 0.48);
          const targetY = isBus ? 1.05 : 1.36;
          const k = Math.min(1, this.boardingTimer / 0.85);
          this.player.x += (this.boardingDoor.x - this.player.x) * Math.min(1, dt * 10);
          this.player.z += (targetZ - this.player.z) * Math.min(1, dt * 6);
          this.player.y += (targetY - this.player.y) * Math.min(1, dt * 6);
          this.player.yaw = Math.PI;
          this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
          this.jeetuRig.root.rotation.y = Math.PI;
          this.jeetuRig.animate(t, 3.6, true);
          if (k >= 1 || Math.abs(this.player.z - targetZ) < 0.16) {
            this.jeetuRig.root.visible = false;
            veh.setJeetuBoarded(true);
            this.boardingStage = 'sit_window';
            this.boardingTimer = 0;
            this._snapCameraNextFrame = true; // Crisp cut inside coach so camera never clips roof!
            this._emitUI(true);
          }
        }
        this._camTargetPos.set(this.boardingDoor.x + 3.6, 2.95, sp.z + 0.9);
        this._camLookAt.set(this.boardingDoor.x, 2.1, this.boardingDoor.stepZ);
      } else if (this.boardingStage === 'sit_window') {
        // Brief clear glance INSIDE the hyper-detailed coach/bus showing berths/seats & Jeetu settling in
        veh.setDoorOpen(Math.max(0, 1 - this.boardingTimer / 0.6));
        const seat = veh.getWindowSeatWorldPos();
        if (isBus) {
          this._camTargetPos.set(seat.x - 2.65, 2.48, seat.z - 1.25);
          this._camLookAt.set(seat.x + 0.35, 2.25, seat.z - 0.1);
        } else {
          this._camTargetPos.set(seat.x - 2.6, 2.98, seat.z - 1.38);
          this._camLookAt.set(seat.x + 0.05, 2.72, seat.z + 0.1);
        }
        if (this.boardingTimer > 1.45) {
          this.boardingStage = 'platform_wave';
          this.boardingTimer = 0;
          veh.setDoorOpen(0);
          this._snapCameraNextFrame = true; // Crisp cut outside onto Platform 1!
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'platform_wave') {
        // Platform 1 exterior POV looking straight at the window seat — Jeetu waving bye!
        const seat = veh.getWindowSeatWorldPos();
        this._departureLookX = seat.x;
        this._camTargetPos.set(seat.x + (isBus ? 1.5 : 1.8), isBus ? 2.35 : 2.68, sp.z - (isBus ? 1.1 : 0.8));
        this._camLookAt.set(seat.x, isBus ? 2.35 : 2.68, seat.z + 0.4);
        if (this.boardingTimer > 1.65) {
          this.boardingStage = 'departing';
          this.boardingTimer = 0;
          this.boardingHornSecondDone = false;
          this.sound.playTrainHorn(); // First horn blast
          if (!isBus) this.sound.startTrainChug();
          veh.startDeparture();
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'departing') {
        // Second horn blast shortly after rolling begins
        if (!this.boardingHornSecondDone && this.boardingTimer > 0.65) {
          this.boardingHornSecondDone = true;
          this.sound.playTrainHorn();
        }
        // Hold camera steady on Platform 1 watching Jeetu wave out the window as the vehicle pulls away!
        const seat = veh.getWindowSeatWorldPos();
        this._camTargetPos.set(this._departureLookX + (isBus ? 1.5 : 1.8), isBus ? 2.35 : 2.68, sp.z - (isBus ? 1.1 : 0.8));
        this._camLookAt.set(seat.x, isBus ? 2.35 : 2.68, seat.z + 0.4);
        if (res.done) {
          this.boardingStage = 'window_ride';
          this.boardingTimer = 0;
          this._windowRideChimeDone = false;
          const nextCityObj = STORY_CONFIG.cities[this.cityIndex + 1];
          const bgHex = this.scenicBackdrop.setRoute(this._currentCity().id, nextCityObj?.id || 'eastwood');
          this.scenicScene.background = new THREE.Color(bgHex);
          this.scenicScene.fog.color.setHex(bgHex);
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'window_ride') {
        // Brief scenic bus/train window view with route-specific scenery!
        this.scenicBackdrop.update(dt);
        if (this.rideWaveTimer > 0) this.rideWaveTimer = Math.max(0, this.rideWaveTimer - dt);
        this.scenicCamera.position.y = 0.7 + Math.sin(t * 9.5) * 0.03;
        this.scenicCamera.aspect = this.camera.aspect;
        this.scenicCamera.updateProjectionMatrix();
        if (!this._windowRideChimeDone && this.boardingTimer > 1.8) {
          this._windowRideChimeDone = true;
          this.sound.playStationChime();
        }
        if (this.boardingTimer > 3.6) {
          this.boardingStage = 'idle';
          this.doorAlreadyOpen = false;
          this.arrivalOnlyMode = false;
          this.sound.stopTrainChug();
          const nextCity = STORY_CONFIG.cities[this.cityIndex + 1];
          if (nextCity) {
            this.state = GAME_STATES.MAP_TRAVEL;
            this.mapScene.startTravel(this._currentCity().id, nextCity.id);
            this._syncMapControlsEnabled();
            this._emitUI(true);
          } else {
            this.loadCity(STORY_CONFIG.cities.length - 1);
            this.state = GAME_STATES.PLAYING;
            this._emitUI(true);
          }
        }
      }
    } else if (this.state === GAME_STATES.FINALE_EXCUSES) {
      if (this.cityEntities.jaiuuActor) this.cityEntities.jaiuuActor.animate(t, true, false);
      this.jeetuRig.root.position.set(-3.4, 0.48, 0);
      this.jeetuRig.root.rotation.y = Math.PI / 2;
      this.jeetuRig.animate(t, 0, true);
      this._camTargetPos.set(0, 4.8, 12.4);
      this._camLookAt.set(0, 2.2, 0);
    } else if (this.state === GAME_STATES.FINALE_HUG) {
      this.hugTimer -= dt;
      this.jeetuRig.root.position.set(-0.35, 0.48, 0);
      this.jeetuRig.root.rotation.y = Math.PI / 2;
      this.jeetuRig.animate(t, 0, true, true);
      if (this.cityEntities.jaiuuActor) {
        this.cityEntities.jaiuuActor.root.position.set(0.35, 0.48, 0);
        this.cityEntities.jaiuuActor.animate(t, false, true);
      }
      this._camTargetPos.set(0, 2.8, 7.6);
      this._camLookAt.set(0, 2.0, 0);
      if (this.hugTimer <= 0) {
        this.finale.showCake(true);
        this.state = advanceFinaleFlow(this.state);
        this._emitUI(true);
      }
    } else if (
      this.state === GAME_STATES.FINALE_CAKE_BLOW ||
      this.state === GAME_STATES.FINALE_CAKE_CUT ||
      this.state === GAME_STATES.FINALE_SCRAPBOOK
    ) {
      this.finale.showCake(true);
      const orbit = this.state === GAME_STATES.FINALE_SCRAPBOOK ? Math.sin(t * 0.4) * 2.5 : 0;
      this._camTargetPos.set(orbit, 5.2, 7.4);
      this._camLookAt.set(0, 3.6, 0);
    }

    // Update burst particles with real gravity + ground bounce restitution!
    for (let i = this.cityEntities.particles.length - 1; i >= 0; i--) {
      const p = this.cityEntities.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        this.cityEntities.particles.splice(i, 1);
      } else {
        p.vy -= 18 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const gy = this._groundHeightAt(p.mesh.position.x, p.mesh.position.z) + 0.08;
        if (p.mesh.position.y <= gy && p.vy < 0) {
          p.mesh.position.y = gy;
          p.vy = -p.vy * 0.42;
          p.vx *= 0.72;
          p.vz *= 0.72;
        }
        p.mesh.scale.setScalar(1 - p.age / p.life);
      }
    }

    if (this._snapCameraNextFrame) {
      this._snapCameraNextFrame = false;
      this.camera.position.copy(this._camTargetPos);
    } else {
      const dampRate = this.state === GAME_STATES.DIALOGUE || this.state === GAME_STATES.TICKET_COUNTER ? 11.0 : 7.5;
      const damp = 1 - Math.exp(-dt * dampRate);
      this.camera.position.lerp(this._camTargetPos, damp);
    }
    if (this.camShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
      this.camShake = Math.max(0, this.camShake - dt * 1.4);
    }
    // Final bulletproof safety clamp so damped camera can never slip inside any building wall
    const isInteriorShot = this.state === GAME_STATES.TRAIN_BOARDING && this.boardingStage === 'sit_window';
    if (!isInteriorShot && this.state !== GAME_STATES.TICKET_COUNTER) {
      this._ejectCameraFromColliders(this.camera.position, 0.68);
    }
    this.camera.lookAt(this._camLookAt);

    if (this.state === GAME_STATES.TRAIN_BOARDING && this.boardingStage === 'window_ride') {
      this.renderer.render(this.scenicScene, this.scenicCamera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this._uiSyncAccum += dt;
    if (this._uiSyncAccum > 0.08) {
      this._uiSyncAccum = 0;
      this._emitUI(false);
    }
  }

  _emitUI(force) {
    if (!force && !this.onStateChange) return;
    const city = this._currentCity();
    const nearby = this.state === GAME_STATES.PLAYING
      ? checkProximityInteractable(this.player, city, this.interactedIds, this.hasTicket, this.cow)
      : null;

    const chestsDone = this.cityEntities.chests.filter((c) => c.opened).length;
    const chestsTotal = this.cityEntities.chests.length;
    const npcsList = city.npcs || [];
    const npcsDone = npcsList.filter((n) => this.interactedIds.has(n.id)).length;
    const npcsTotal = npcsList.length;

    this.onStateChange({
      state: this.state,
      difficultyId: this.difficultyId,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      city,
      cityIndex: this.cityIndex,
      totalCities: STORY_CONFIG.cities.length,
      cupcakes: this.cupcakes,
      chestsOpened: this.chestsOpened,
      treasures: this.treasures,
      cowJoined: this.cow.joined,
      cowComing: this.cowCallTimer > 0,
      introPage: this.introPage,
      dialogue: this.dialogue,
      nearby,
      hasTicket: this.hasTicket,
      guideLabel: this.guideLabel,
      boardingStage: this.boardingStage,
      sarovarMode: this.sarovarMode,
      templeName: this.templeName,
      activeBuff: this.activeBuff ? { ...this.activeBuff } : null,
      activeNote: this.activeNote,
      activeGift: this.activeGift,
      giftsCollected: this.giftsCollected,
      giftsTotal: 8,
      notesFound: this.collectedNoteIds.size,
      notesTotal: 10,
      collectedNoteList: STORY_CONFIG.cities.flatMap((c) =>
        (c.stickyNotes || []).filter((n) => this.collectedNoteIds.has(n.id)).map((n) => ({ ...n, cityName: c.name }))
      ),
      capturedPhotos: this.capturedPhotos,
      photoFlash: this.photoFlash,
      hasSavedGame: this.hasSavedGame,
      settings: this.settings,
      wardrobe: this.wardrobe,
      ticketStamped: this.ticketStamped,
      diyasReleased: this.diyasReleased,
      parkRideType: this.parkRideType,
      rideWaveActive: this.rideWaveTimer > 0,
      minimap: this.state === GAME_STATES.PLAYING
        ? {
            px: this.player.x,
            pz: this.player.z,
            pyaw: this.player.yaw,
            townR: city.townRadius || 44,
            stationPos: city.stationPos,
            cow: this.cow.joined || city.id === 'betma' ? { x: this.cow.x, z: this.cow.z, joined: this.cow.joined } : null,
            chests: this.cityEntities.chests.filter((c) => !c.opened).map((c) => ({ x: c.data.x, z: c.data.z })),
            gifts: (city.npcs || []).filter((n) => n.giftDish && !this.interactedIds.has(`gift_${n.id}`)).map((n) => ({ x: n.x, z: n.z })),
            notes: (city.stickyNotes || []).filter((n) => !this.collectedNoteIds.has(n.id)).map((n) => ({ x: n.x, z: n.z })),
            landmarks: (city.landmarks || []).map((lm) => ({ x: lm.x, z: lm.z || 0, type: lm.type })),
          }
        : null,
      selectedMapCityId: this.selectedMapCityId,
      cityProgress: { chestsDone, chestsTotal, npcsDone, npcsTotal },
      dashRatio: this.dashCooldown / this.dashMaxCooldown,
      muted: this.muted,
      paused: this.paused,
      mapPeek: this.mapPeek,
      mapLabels: this._isMapActive() ? this.mapLabels : [],
      toast: this.toast,
      excusesPopped: this.excusesPopped,
      excuseReply: this.excuseReply,
      blowProgress: this.blowProgress,
      cutComplete: this.cutComplete,
    });
  }

  dispose() {
    this._disposed = true;
    cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPtrDown);
    window.removeEventListener('pointermove', this._onPtrMove);
    window.removeEventListener('pointerup', this._onPtrUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.mapControls.dispose();
    this.footsteps?.dispose();
    this.livingWorld?.dispose();
    this.sound.dispose();
    this.textures.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
