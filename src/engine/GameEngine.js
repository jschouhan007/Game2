import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  GAME_STATES,
  STORY_CONFIG,
  EATING_REACTIONS,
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
  createGiftDishMesh,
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
    this.giftHandover = null;
    this.benchEat = null;
    this._safeCamDist = 11.5;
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
    this.activeMiniGame = null;
    this.templeAartiActive = false;
    this.templePrasadIds = new Set();
    this.templeLaddooOfferedIds = new Set();
    this.templeAction = 'pray';
    this.templeActionTimer = 0;
    this._bellHitSoundDone = false;
    this.aartiPetalTimer = 0;
    this.cityArrivalMode = false;
    this.arrivalTransportType = null;
    this._firstFrameDone = false;
    this._sarovarSplashCooldown = 0;
    this._lastChimeHour = -1;
    this.boatRide = {
      active: false,
      x: 140.2,
      z: 120.0,
      yaw: Math.PI / 2,
      speed: 0,
      cupcakesCollected: 0,
      totalCupcakes: 6,
      reachedIsland: false,
      bonusClaimed: false,
      rippleAccum: 0,
    };
    this.football = {
      active: false,
      bx: 0,
      by: 0.34,
      bz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      goals: 0,
      timer: 35,
      goalieZ: 0,
      goalieDir: 1,
      kickCooldown: 0,
      goalFlash: 0,
      rewardGiven: false,
    };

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

    // Foundation world-feel systems
    this.timeMode = 'auto'; // 'auto' | 'dawn' | 'day' | 'dusk' | 'night'
    this.dayTimeHours = 9.2;
    this._nightFactor = 0;
    this.visitedLandmarks = new Set();
    this.activeApproachSign = null;
    this.activeCalmZone = null;
    this.npcChatBubble = null;
    this.travelBanner = null;
    this._travelBannerTimer = 0;
    this._ptrDownPos = { x: 0, y: 0 };
    this._calmZoneAmbientOn = false;

    // Prompt 7: Quests, 5 floating memory photos, friendly guide & transport choices
    this.foundPhotoIds = new Set();
    this.completedQuestSteps = new Set();
    this.activeMemoryPhoto = null;
    this.guideMessage = null;
    this.indoreTransportModal = false;
    this._autoNightDoneCities = new Set();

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
    this._onContextLost = (e) => {
      e.preventDefault();
    };
    this._onContextRestored = () => {
      this._emitUI(true);
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored);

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

    this.camera = new THREE.PerspectiveCamera(48, Math.max(1, w) / Math.max(1, h), 0.25, 450);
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

  _arrivalIsBus() {
    return this.arrivalTransportType ? this.arrivalTransportType === 'bus' : this._isBusCity();
  }

  _activeTransport() {
    if (this.cityArrivalMode && this.arrivalTransportType) {
      return this.arrivalTransportType === 'bus' ? this.bus : this.train;
    }
    return this._isBusCity() ? this.bus : this.train;
  }

  _stationOrArrivalPos() {
    const city = this._currentCity();
    if (this.cityArrivalMode && this.arrivalTransportType === 'bus' && city?.busArrivalPos) {
      return city.busArrivalPos;
    }
    return city?.stationPos || { x: 10, z: -30 };
  }

  _playHorn(isBus) {
    if (isBus) this.sound.playBusHorn();
    else this.sound.playTrainHorn();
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
    this.sarovarPondCenter = built.sarovarCenter || { x: 0, z: 23.6 };
    this.cityBuilder.attachCityExtras?.(built.group, city, this.foundPhotoIds, this.completedQuestSteps);
    this.train.reset();
    this.bus.reset();
    this.finale.reset();
    this.finale.group.visible = city.id === 'eastwood';
    if (city.id === 'eastwood') {
      const gz = city.finaleGazebo || { x: 0, z: -100 };
      this.finale.group.position.set(gz.x, 0, gz.z);
    }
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
    this.templeAartiActive = false;
    this.templeAction = 'pray';
    this.templeActionTimer = 0;
    this._bellHitSoundDone = false;
    this.aartiPetalTimer = 0;
    this.jeetuRig.setGiftDish(null);
    this.activeMiniGame = null;
    this.cityArrivalMode = false;
    this.football.active = false;
    this.boatRide.active = false;
    this.sound.stopTempleMusic(true);
    this.sound.setCalmZoneAmbient?.(false);
    this._calmZoneAmbientOn = false;
    this.activeCalmZone = null;
    this.activeApproachSign = null;
    this.npcChatBubble = null;
    // Sync starting clock hour to the city mood when in auto mode
    const moodStartHour = {
      morning_golden: 7.8,
      bright_afternoon: 12.2,
      warm_sunset: 17.6,
      festive_twilight: 19.3,
      starry_night_fairy_lights: 21.8,
    };
    if (this.timeMode === 'auto') {
      this.dayTimeHours = moodStartHour[city.mood] ?? 10.0;
    }
    this._lastChimeHour = Math.floor(((this.dayTimeHours % 24) + 24) % 24);
    this._nightFactor = this.cityBuilder.setDayNight(this.dayTimeHours);
    if (this.giftHandover?.mesh) {
      this.scene.remove(this.giftHandover.mesh);
      this.giftHandover = null;
    }
    this.benchEat = null;
    this.jeetuRig.setHappyEating?.(false);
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
    if (city.cityQuest) {
      this.guideMessage = {
        title: `${city.name} · ${city.cityQuest.title}`,
        text: `${city.cityQuest.summary}${city.memoryPhoto ? ' Also keep an eye out for a glowing hidden photo!' : ''}`,
      };
    }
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
      foundPhotoIds: Array.from(this.foundPhotoIds),
      completedQuestSteps: Array.from(this.completedQuestSteps),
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
    this.foundPhotoIds = new Set(saved.foundPhotoIds || []);
    this.completedQuestSteps = new Set(saved.completedQuestSteps || []);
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
    const lm = this.activeTempleLandmark;
    if (this.state === GAME_STATES.TEMPLE_PRAYER && lm) {
      // Position Jeetu right beneath the ceiling-hanging bell so her raised hand visibly hits it!
      const ry = lm.rotY || 0;
      this.player.x = lm.x + 2.38 * Math.sin(ry);
      this.player.z = (lm.z || 0) + 2.38 * Math.cos(ry);
      this.player.y = 0.26;
      this.player.yaw = ry + Math.PI;
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = this.player.yaw;
      this.jeetuRig.setGiftDish(null);
      this.templeAction = 'bell';
      this.templeActionTimer = 1.65;
      this._bellHitSoundDone = false;
      this._showToast('Jeetu reaches up to ring the hanging temple bell!', 2.2);
      this._emitUI(true);
      return;
    }
    this.sound.playTempleBell();
    this.cityBuilder.ringTempleBell(lm?.type);
    if (lm) {
      this._spawnBurst(lm.x, 4.7, lm.z || 0, 0xfacc15, 10);
    }
    this._showToast('Ding! The brass temple bell echoes warmly!', 2.2);
    this._emitUI(true);
  }

  waveTempleAarti() {
    this.sound.unlock();
    const lm = this.activeTempleLandmark;
    if (!lm || this.state !== GAME_STATES.TEMPLE_PRAYER) return;
    this.sound.playTempleBell();
    this.cityBuilder.triggerTempleAarti(lm.type);
    this.templeAartiActive = true;
    this.templeAction = 'aarti';
    this.templeActionTimer = 3.8;
    this.jeetuRig.setGiftDish(null);
    this.aartiPetalTimer = 3.8;
    const ry = lm.rotY || 0;
    const fx = Math.sin(ry);
    const fz = Math.cos(ry);
    this.player.x = lm.x + 1.35 * fx;
    this.player.z = (lm.z || 0) + 1.35 * fz;
    this.player.y = 0.26;
    this.player.yaw = ry + Math.PI;
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    // Warm marigold & rose petal shower over the shrine
    this._spawnBurst(lm.x - fx * 1.1, 4.4, (lm.z || 0) - fz * 1.1, 0xf59e0b, 14);
    this._spawnBurst(lm.x - fx * 1.1, 4.2, (lm.z || 0) - fz * 1.1, 0xf472b6, 12);

    const city = this._currentCity();
    const prasadKey = `${city.id}_${lm.type}`;
    if (!this.templePrasadIds.has(prasadKey)) {
      this.templePrasadIds.add(prasadKey);
      const isMahadev = lm.type === 'betma_mandir';
      const isEastwood = lm.type === 'eastwood_temple';
      const dishName = isMahadev
        ? 'Mahadev Vibhuti & Panchamrit'
        : isEastwood
        ? 'Vrindavan Mishri Makhan'
        : 'Sacred Temple Prasad';
      this.giftsCollected.push({
        id: prasadKey,
        shopName: lm.name || 'Sacred Mandir',
        dishName,
        npcName: isMahadev ? 'Kundeshwar Mahadev' : 'Shri Radha Krishna',
        cityName: city.name,
      });
      this.cupcakes += 3;
      this.sound.playChestOpen();
      this._showToast(`Clockwise Aarti complete! Received ${dishName}! (+3 cupcakes)`, 3.4);
      this._saveProgress();
    } else {
      this._showToast('Warm clockwise Aarti flame glows over the shrine!', 2.4);
    }
    this._emitUI(true);
  }

  offerTempleLaddoos() {
    this.sound.unlock();
    const lm = this.activeTempleLandmark;
    if (!lm || this.state !== GAME_STATES.TEMPLE_PRAYER) return;
    const ry = lm.rotY || 0;
    const fx = Math.sin(ry);
    const fz = Math.cos(ry);
    const rx = Math.cos(ry);
    const rz = -Math.sin(ry);
    // Position Jeetu gently in front of the sanctum holding the golden brass thali of saffron laddoos
    this.player.x = lm.x + 1.25 * fx - rx * 0.3;
    this.player.z = (lm.z || 0) + 1.25 * fz - rz * 0.3;
    this.player.y = 0.26;
    this.player.yaw = ry + Math.PI;
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    this.jeetuRig.setGiftDish('laddoo_thali');
    this.templeAction = 'laddoo';
    this.templeActionTimer = 3.6;
    this.aartiPetalTimer = Math.max(this.aartiPetalTimer, 2.8);
    this.sound.playTempleBell();
    this._spawnBurst(lm.x - fx * 0.9, 3.6, (lm.z || 0) - fz * 0.9, 0xf97316, 14);
    this._spawnBurst(lm.x - fx * 0.9, 3.8, (lm.z || 0) - fz * 0.9, 0xfde047, 12);

    const city = this._currentCity();
    const ladKey = `${city.id}_${lm.type}_laddoo`;
    if (!this.templeLaddooOfferedIds.has(ladKey)) {
      this.templeLaddooOfferedIds.add(ladKey);
      this.cupcakes += 3;
      this.sound.playChestOpen();
      this._showToast(
        lm.type === 'betma_mandir'
          ? 'Offered saffron motichoor laddoos to Kundeshwar Mahadev! (+3 cupcakes)'
          : 'Offered saffron motichoor laddoos to Shri Radha & Krishna! (+3 cupcakes)',
        3.5
      );
      this._saveProgress();
    } else {
      this._showToast('Fresh saffron laddoos offered with warm devotion!', 2.6);
    }
    this._emitUI(true);
  }

  openMiniGame(gameId) {
    this.sound.unlock();
    if (!gameId) return;
    this.sound.playClick();
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    if (this.state === GAME_STATES.DIALOGUE) {
      if (this.activeNpc) this.interactedIds.add(this.activeNpc.id);
      this.dialogue = null;
      this.activeNpc = null;
      this.state = GAME_STATES.PLAYING;
    }
    this.activeMiniGame = gameId;
    this._emitUI(true);
  }

  closeMiniGame() {
    this.sound.playClick();
    this.activeMiniGame = null;
    this._emitUI(true);
  }

  completeMiniGame({ gameId, score = 0 }) {
    this.sound.unlock();
    this.cupcakes += 5;
    this.sound.playChestOpen();
    this._spawnBurst(this.player.x, this.player.y + 2.0, this.player.z, 0xfbbf24, 14);
    this._spawnBurst(this.player.x, this.player.y + 2.2, this.player.z, 0xf472b6, 10);
    const labelMap = {
      chai_pour: 'Kulhad Chai',
      sev_toss: '56 Dukan Chaat',
      jalebi_swirl: 'Hot Jalebi',
      kite_catch: 'Kite & Petals',
    };
    this._saveProgress();
    this._showToast(`${labelMap[gameId] || 'City Mini-Game'} complete (${score} pts)! +5 Cupcakes`, 3.2);
    this._emitUI(true);
  }

  _pitchLocalToWorld(lx, lz) {
    const pitch = this.cityBuilder.footballPitch;
    const lm = pitch?.landmark || { x: 26, z: 4, rotY: Math.PI / 2 };
    const ry = lm.rotY || 0;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    return {
      x: lm.x + lx * cosR + lz * sinR,
      z: (lm.z || 0) - lx * sinR + lz * cosR,
    };
  }

  _worldToPitchLocal(wx, wz) {
    const pitch = this.cityBuilder.footballPitch;
    const lm = pitch?.landmark || { x: 26, z: 4, rotY: Math.PI / 2 };
    const ry = lm.rotY || 0;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const dx = wx - lm.x;
    const dz = wz - (lm.z || 0);
    return {
      x: dx * cosR - dz * sinR,
      z: dx * sinR + dz * cosR,
    };
  }

  startFootballMatch() {
    this.sound.unlock();
    const pitch = this.cityBuilder.footballPitch;
    if (!pitch) {
      this._showToast('Football ground is in Khandwa city!', 2.4);
      this._emitUI(true);
      return;
    }
    this.sound.playWhistle();
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    if (this.state === GAME_STATES.DIALOGUE) {
      if (this.activeNpc) this.interactedIds.add(this.activeNpc.id);
      this.dialogue = null;
      this.activeNpc = null;
    }
    this.activeMiniGame = null;
    this.football = {
      active: true,
      bx: 0,
      by: 0.34,
      bz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      goals: 0,
      timer: 45,
      goalieZ: 0,
      goalieDir: 1,
      kickCooldown: 0,
      goalFlash: 0,
      rewardGiven: false,
    };
    const spawnW = this._pitchLocalToWorld(-4.2, 0);
    this.player.x = spawnW.x;
    this.player.z = spawnW.z;
    this.player.y = 0.08;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    const goalW = this._pitchLocalToWorld(8.0, 0);
    this.player.yaw = Math.atan2(goalW.x - spawnW.x, goalW.z - spawnW.z);
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    if (pitch.ball) {
      pitch.ball.position.set(0, 0.34, 0);
    }
    this.state = GAME_STATES.FOOTBALL_MATCH;
    this._snapCameraNextFrame = true;
    this._showToast('Kickoff! Run into the ball to shoot past the keeper! Score 3 goals for a trophy!', 3.6);
    this._emitUI(true);
  }

  exitFootballMatch() {
    this.sound.playClick();
    this.football.active = false;
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    const exitW = this._pitchLocalToWorld(-10.8, 0);
    this.player.x = exitW.x;
    this.player.z = exitW.z;
    this.player.y = this._groundHeightAt(exitW.x, exitW.z);
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.state = GAME_STATES.PLAYING;
    this._snapCameraNextFrame = true;
    this._emitUI(true);
  }

  startBoatRide() {
    const city = this._currentCity();
    const boat = this.cityBuilder.khandwaBoat;
    if (city?.id !== 'khandwa' || !boat) {
      this._showToast('The boat ride is at Hanuwantiya Jetty in Khandwa!', 2.4);
      return;
    }
    this.sound.unlock();
    this.sound.playClick();
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    const cupcakesList = this.cityBuilder.khandwaBoatCupcakes || [];
    this.boatRide = {
      active: true,
      x: boat.position.x,
      z: boat.position.z,
      yaw: boat.rotation.y || Math.PI / 2,
      speed: 0,
      cupcakesCollected: cupcakesList.filter((c) => c.collected).length,
      totalCupcakes: cupcakesList.length || 6,
      reachedIsland: false,
      bonusClaimed: false,
      rippleAccum: 0,
    };
    this.jeetuRig.setGiftDish(null);
    this.state = GAME_STATES.BOAT_RIDE;
    this._snapCameraNextFrame = true;
    this._showToast('Steer with WASD or joystick — gather golden cupcakes and dock at the island!', 3.6);
    this._emitUI(true);
  }

  exitBoatRide() {
    this.sound.playClick();
    const city = this._currentCity();
    const tipX = (city?.boatBay?.jettyTipX ?? 137.0) - 2.2;
    const tipZ = city?.boatBay?.jettyTipZ ?? 120.0;
    this.boatRide.active = false;
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    this.player.x = tipX;
    this.player.z = tipZ;
    this.player.y = this._groundHeightAt(tipX, tipZ);
    this.player.yaw = -Math.PI / 2;
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.set(0, this.player.yaw, 0);
    this.state = GAME_STATES.PLAYING;
    this._snapCameraNextFrame = true;
    this._emitUI(true);
  }

  _updateBoatRide(dt, t) {
    const city = this._currentCity();
    const boat = this.cityBuilder.khandwaBoat;
    if (!boat || !city?.boatBay) {
      this.exitBoatRide();
      return;
    }
    const br = this.boatRide;
    const bay = city.boatBay;
    let throttle = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);
    let steer = (this.keys.a ? 1 : 0) - (this.keys.d ? 1 : 0);
    if (Math.hypot(this.joy.x, this.joy.y) > 0.12) {
      throttle = -this.joy.y;
      steer = -this.joy.x;
    }

    const targetSpeed = throttle * 11.2;
    br.speed += (targetSpeed - br.speed) * (1 - Math.exp(-dt * 3.8));
    if (Math.abs(steer) > 0.01) {
      br.yaw += steer * dt * 1.95 * (br.speed < -0.5 ? -1 : 1);
    }

    let nx = br.x + Math.sin(br.yaw) * br.speed * dt;
    let nz = br.z + Math.cos(br.yaw) * br.speed * dt;
    nx = Math.max(bay.minX, Math.min(bay.maxX, nx));
    nz = Math.max(bay.minZ, Math.min(bay.maxZ, nz));

    // Keep boat gliding outside the island sandy shoreline ring
    const dxI = nx - bay.islandX;
    const dzI = nz - bay.islandZ;
    const dI = Math.hypot(dxI, dzI);
    const minIslandR = bay.islandRadius + 3.8;
    if (dI < minIslandR && dI > 0.01) {
      nx = bay.islandX + (dxI / dI) * minIslandR;
      nz = bay.islandZ + (dzI / dI) * minIslandR;
      br.speed *= 0.65;
    }

    br.x = nx;
    br.z = nz;
    boat.position.set(br.x, 0.34 + Math.sin(t * 2.8) * 0.06, br.z);
    boat.rotation.y = br.yaw;
    boat.rotation.z = -steer * 0.06;
    boat.rotation.x = Math.sin(t * 2.2) * 0.025 - throttle * 0.03;

    // Seat Jeetu inside the boat facing forward
    this.jeetuRig.root.position.set(br.x, 0.56 + Math.sin(t * 2.8) * 0.06, br.z);
    this.jeetuRig.root.rotation.set(0, br.yaw, 0);
    this.jeetuRig.animate(t, 0, true, false, 'sit');

    // Trailing wake ripples
    br.rippleAccum += dt;
    if (br.rippleAccum > 0.24 && Math.abs(br.speed) > 1.0) {
      br.rippleAccum = 0;
      this.livingWorld.spawnWaterRipple(
        br.x - Math.sin(br.yaw) * 2.3,
        0.26,
        br.z - Math.cos(br.yaw) * 2.3,
        1.75
      );
    }

    // Collect spinning golden water cupcakes
    for (const c of this.cityBuilder.khandwaBoatCupcakes || []) {
      if (c.collected) continue;
      if (Math.hypot(br.x - c.x, br.z - c.z) < 4.2) {
        c.collected = true;
        c.mesh.visible = false;
        br.cupcakesCollected += 1;
        this.cupcakes += 1;
        this.sound.playTempleBell();
        this._spawnBurst(c.x, 1.35, c.z, 0xfde047, 10);
        this._showToast(`Golden Cupcake ${br.cupcakesCollected}/${br.totalCupcakes}!`, 1.7);
        this._emitUI(true);
      }
    }

    // Island dock celebration & one-time +5 cupcake bonus
    if (!br.reachedIsland && Math.hypot(br.x - bay.pierDockX, br.z - bay.pierDockZ) < 6.8) {
      br.reachedIsland = true;
      if (!br.bonusClaimed) {
        br.bonusClaimed = true;
        this.cupcakes += 5;
      }
      this.sound.playClockTowerChime?.();
      this._spawnBurst(bay.pierDockX, 1.8, bay.pierDockZ, 0x38bdf8, 16);
      this._showToast('Welcome to Hanuwantiya Island! +5 bonus cupcakes!', 3.6);
      this._emitUI(true);
    }

    // Smooth elevated chase camera behind the boat
    const behindX = br.x - Math.sin(br.yaw) * 14.5;
    const behindZ = br.z - Math.cos(br.yaw) * 14.5;
    this._camTargetPos.set(behindX, 7.6, behindZ);
    this._camLookAt.set(br.x + Math.sin(br.yaw) * 4.5, 1.4, br.z + Math.cos(br.yaw) * 4.5);
  }

  _updateFootballMatch(dt, t) {
    const pitch = this.cityBuilder.footballPitch;
    if (!pitch) {
      this.exitFootballMatch();
      return;
    }
    const fb = this.football;
    fb.kickCooldown = Math.max(0, fb.kickCooldown - dt);
    fb.goalFlash = Math.max(0, fb.goalFlash - dt);
    fb.timer = Math.max(0, fb.timer - dt);

    // Move Jeetu using camera-relative ground controls clamped cleanly to the pitch apron
    const forwardX = this._camLookAt.x - this.camera.position.x;
    const forwardZ = this._camLookAt.z - this.camera.position.z;
    const fl = Math.hypot(forwardX, forwardZ) || 1;
    const fx = forwardX / fl;
    const fz = forwardZ / fl;
    const rx = -fz;
    const rz = fx;
    let inX = this.joy.x;
    let inY = -this.joy.y;
    if (this.keys.a) inX -= 1;
    if (this.keys.d) inX += 1;
    if (this.keys.w) inY += 1;
    if (this.keys.s) inY -= 1;
    const il = Math.hypot(inX, inY);
    if (il > 1) {
      inX /= il;
      inY /= il;
    }
    const moveX = rx * inX + fx * inY;
    const moveZ = rz * inX + fz * inY;
    const speed = il > 0.05 ? 7.8 : 0;
    this.player.vx = moveX * speed;
    this.player.vz = moveZ * speed;
    const nextW = { x: this.player.x + this.player.vx * dt, z: this.player.z + this.player.vz * dt };
    const nextL = this._worldToPitchLocal(nextW.x, nextW.z);
    nextL.x = Math.max(-9.6, Math.min(9.6, nextL.x));
    nextL.z = Math.max(-6.6, Math.min(6.6, nextL.z));
    const clampedW = this._pitchLocalToWorld(nextL.x, nextL.z);
    this.player.x = clampedW.x;
    this.player.z = clampedW.z;
    this.player.y = 0.08;
    if (speed > 0.2) {
      this.player.yaw = Math.atan2(this.player.vx, this.player.vz);
    }
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    this.jeetuRig.animate(t, speed, true, false, 'normal');

    // Animate goalkeeper patrolling across the East goal mouth
    fb.goalieZ += fb.goalieDir * 2.55 * dt;
    if (fb.goalieZ > 1.75) {
      fb.goalieZ = 1.75;
      fb.goalieDir = -1;
    } else if (fb.goalieZ < -1.75) {
      fb.goalieZ = -1.75;
      fb.goalieDir = 1;
    }
    if (pitch.goalie) {
      pitch.goalie.position.z = fb.goalieZ;
      pitch.goalie.rotation.y = -Math.PI / 2 + Math.sin(t * 5.0) * 0.12;
    }

    // Check Jeetu kick impulse against ball in local pitch coordinates
    const pLoc = nextL;
    const dx = fb.bx - pLoc.x;
    const dz = fb.bz - pLoc.z;
    const dBall = Math.hypot(dx, dz);
    if (dBall < 1.02 && fb.kickCooldown <= 0) {
      const nx = dBall > 0.01 ? dx / dBall : 1;
      const nz = dBall > 0.01 ? dz / dBall : 0;
      const kickPower = speed > 1.0 ? 11.8 : 7.4;
      fb.vx = nx * kickPower + (fb.bx - pLoc.x) * 1.8;
      fb.vz = nz * kickPower;
      fb.vy = 2.6;
      fb.kickCooldown = 0.24;
      this.sound.playClick();
      const bw = this._pitchLocalToWorld(fb.bx, fb.bz);
      this._spawnBurst(bw.x, 0.45, bw.z, 0xffffff, 5);
    }

    // Ball physics (gravity, bounce, friction, pitch walls)
    fb.vy -= 14.5 * dt;
    fb.bx += fb.vx * dt;
    fb.by += fb.vy * dt;
    fb.bz += fb.vz * dt;
    if (fb.by < 0.34) {
      fb.by = 0.34;
      fb.vy = Math.abs(fb.vy) > 0.8 ? -fb.vy * 0.42 : 0;
      fb.vx *= Math.pow(0.28, dt);
      fb.vz *= Math.pow(0.28, dt);
    } else {
      fb.vx *= Math.pow(0.75, dt);
      fb.vz *= Math.pow(0.75, dt);
    }

    // Goalkeeper block collision at x ~ 7.65
    if (fb.bx > 7.15 && fb.bx < 8.15 && Math.abs(fb.bz - fb.goalieZ) < 0.82 && fb.vx > 0) {
      fb.vx = -Math.abs(fb.vx) * 0.78 - 2.2;
      fb.vz += (fb.bz - fb.goalieZ) * 4.5;
      fb.vy = Math.max(fb.vy, 1.8);
      this.sound.playClick();
      this._showToast('Saved by the keeper! Aim for the corner!', 1.6);
    }

    // Side touchlines
    if (fb.bz > 5.75) {
      fb.bz = 5.75;
      fb.vz = -Math.abs(fb.vz) * 0.65;
    } else if (fb.bz < -5.75) {
      fb.bz = -5.75;
      fb.vz = Math.abs(fb.vz) * 0.65;
    }

    // Check goals into East or West nets!
    const inGoalMouth = Math.abs(fb.bz) < 2.05;
    if (fb.bx > 8.65 && inGoalMouth) {
      fb.goals += 1;
      fb.goalFlash = 1.9;
      this.cupcakes += 2;
      this.sound.playWhistle();
      this.sound.playFirework();
      const gw = this._pitchLocalToWorld(8.6, fb.bz);
      this._spawnBurst(gw.x, 1.6, gw.z, 0xfbbf24, 18);
      this._spawnBurst(gw.x, 1.8, gw.z, 0x22c55e, 14);
      if (fb.goals >= 3 && !fb.rewardGiven) {
        fb.rewardGiven = true;
        this.cupcakes += 5;
        this.giftsCollected.push({
          id: 'khandwa_striker_trophy',
          shopName: 'Khandwa Football Ground',
          dishName: 'Khandwa Striker Trophy',
          npcName: 'Lala Ji & Crowd',
          cityName: 'Khandwa',
        });
        this._saveProgress();
        this._showToast('GOOOAL! Hat-trick! Won the Khandwa Striker Trophy (+5 Cupcakes)!', 3.6);
      } else {
        this._showToast(`GOOOAL! Score: ${fb.goals} (+2 Cupcakes)`, 2.2);
      }
      fb.bx = 0;
      fb.by = 0.34;
      fb.bz = 0;
      fb.vx = 0;
      fb.vy = 0;
      fb.vz = 0;
      this._emitUI(true);
    } else if (fb.bx > 8.75 && !inGoalMouth) {
      fb.bx = 8.75;
      fb.vx = -Math.abs(fb.vx) * 0.65;
    } else if (fb.bx < -8.75) {
      fb.bx = -8.75;
      fb.vx = Math.abs(fb.vx) * 0.65;
    }

    if (pitch.ball) {
      pitch.ball.position.set(fb.bx, fb.by, fb.bz);
      pitch.ball.rotation.z -= fb.vx * dt * 2.2;
      pitch.ball.rotation.x += fb.vz * dt * 2.2;
    }

    // Elevated sideline broadcast camera framing the full pitch, Jeetu, ball & goals
    const lm = pitch.landmark || { x: 26, z: 4, rotY: Math.PI / 2 };
    const camW = this._pitchLocalToWorld(fb.bx * 0.28, 17.5);
    const lookW = this._pitchLocalToWorld(fb.bx * 0.35 + 1.2, 0);
    this._camTargetPos.set(camW.x, 12.2, camW.z);
    this._camLookAt.set(lookW.x, 0.9, lookW.z);
    if (this._snapCameraNextFrame) {
      this._camLookAt.set(lm.x, 0.9, lm.z || 0);
    }
    this.livingWorld.update(t, dt, null, false, null);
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
    const isBus = this._isBusCity();
    this._playHorn(isBus);
    this.rideWaveTimer = 1.4;
    this._showToast(isBus ? 'Honk-honk! Waving to Malwa hills!' : 'CHOO-CHOO! Waving out the window!', 2.0);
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
      const halfLen = isBus ? 20 : 27;
      // Raised widened concrete Platform 1
      if (x >= sp.x - halfLen && x <= sp.x + halfLen && z >= sp.z - 5.6 && z <= sp.z + 5.6) {
        return 0.85;
      }
      // Walkable west access ramp
      if (x >= sp.x - (halfLen + 6.8) && x < sp.x - halfLen && z >= sp.z - 2.2 && z <= sp.z + 5.6) {
        return ((x - (sp.x - (halfLen + 6.8))) / 6.8) * 0.85;
      }
      // Walkable south avenue stair apron up to Platform 1
      if (Math.abs(x - sp.x) <= 4.2 && z > sp.z + 5.6 && z <= sp.z + 8.6) {
        return Math.max(0, 1 - (z - (sp.z + 5.6)) / 3.0) * 0.85;
      }
    }
    // Eastwood Village Birthday Gazebo raised deck (relocated to Celebration Lawn)
    if (city.id === 'eastwood') {
      const gz = city.finaleGazebo || { x: 0, z: -100 };
      if (Math.hypot(x - gz.x, z - gz.z) <= 6.5) {
        return 0.48;
      }
      return 0;
    }
    const rCenter = Math.hypot(x, z);
    // Circular garden & inner promenade stepped curbs
    if (rCenter <= 8.35) return 0.11;
    if (rCenter <= 13.85) return 0.06;
    return 0;
  }

  _surfaceFrictionAt(x, z) {
    const city = this._currentCity();
    const sp = city.stationPos;
    if (sp && Math.abs(x - sp.x) <= 27 && Math.abs(z - sp.z) <= 5.6) return 11.5; // concrete platform
    const r = Math.hypot(x, z);
    if (r <= 13.85 || (r >= 15.2 && r <= 22.8)) return 10.5; // crisp cobblestone grip
    return 7.8; // soft lawn grass slight glide
  }

  _enforceTownBounds(x, z, city) {
    const townR = city.townRadius || 35;
    const sp = city.stationPos;
    // Allow north corridor straight out to the widened Bus Stand / Railway Station platform!
    if (sp && z < -20 && z >= sp.z - 5.2 && Math.abs(x - sp.x) <= (city.transportType === 'bus' ? 20.5 : 27.0)) {
      return { x, z, hit: false, nx: 0, nz: 0 };
    }
    // Allow south ramp up to station platform
    if (sp && z < -18 && z >= sp.z + 5.2 && Math.abs(x - sp.x) <= 4.6) {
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

  _resolveCameraCollision(ox, oy, oz, dx, dy, dz, margin = 0.42) {
    const vx = dx - ox;
    const vy = dy - oy;
    const vz = dz - oz;
    const dist = Math.hypot(vx, vy, vz);
    if (dist < 0.05) return { x: dx, y: dy, z: dz, blocked: false };

    // Ignore colliders that already contain the ray origin (e.g. standing right beside a wall/pillar)
    // so step #1 never traps the camera inside Jeetu's head!
    const activeColliders = [];
    for (const c of this.cityEntities.colliders) {
      const maxH = (c.maxY ?? 12) + 0.55;
      if (oy > maxH && dy > maxH) continue;
      if (c.shape === 'cyl') {
        if (Math.hypot(ox - c.x, oz - c.z) >= c.r + margin) activeColliders.push(c);
      } else if (!(ox > c.minX - margin && ox < c.maxX + margin && oz > c.minZ - margin && oz < c.maxZ + margin)) {
        activeColliders.push(c);
      }
    }

    const step = 0.28;
    const steps = Math.ceil(dist / step);
    let safeX = dx;
    let safeY = dy;
    let safeZ = dz;
    let blocked = false;
    let safeK = 1.0;

    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const tx = ox + vx * k;
      const ty = oy + vy * k;
      const tz = oz + vz * k;
      let hit = false;
      for (const c of activeColliders) {
        const maxH = (c.maxY ?? 12) + 0.55;
        if (ty > maxH) continue;
        if (c.shape === 'cyl') {
          if (Math.hypot(tx - c.x, tz - c.z) < c.r + margin) {
            hit = true;
            break;
          }
        } else if (tx > c.minX - margin && tx < c.maxX + margin && tz > c.minZ - margin && tz < c.maxZ + margin) {
          hit = true;
          break;
        }
      }
      if (hit) {
        blocked = true;
        safeK = Math.max(0.0, (i - 1) / steps);
        safeX = ox + vx * safeK;
        safeY = oy + vy * safeK;
        safeZ = oz + vz * safeK;
        break;
      }
    }

    // Crane-lift smoothly above obstacles instead of slamming the lens into Jeetu's upper head!
    const horizDist = Math.hypot(safeX - ox, safeZ - oz);
    const minHoriz = 2.6;
    if (blocked && horizDist < minHoriz) {
      const dirLen = Math.hypot(vx, vz) || 1;
      const ux = vx / dirLen;
      const uz = vz / dirLen;
      const liftRatio = 1 - Math.min(1, horizDist / minHoriz);
      safeX = ox + ux * Math.max(horizDist, minHoriz * 0.85);
      safeZ = oz + uz * Math.max(horizDist, minHoriz * 0.85);
      safeY = Math.max(safeY, oy + 1.35 + liftRatio * 2.8);
    }
    return { x: safeX, y: Math.max(1.45, safeY), z: safeZ, blocked, dist: Math.hypot(safeX - ox, safeY - oy, safeZ - oz) };
  }

  _ejectCameraFromColliders(pos, margin = 0.42) {
    // Only apply gentle single-pass wall ejection when deep inside a tall solid wall,
    // and never push the camera into Jeetu's head volume!
    for (const c of this.cityEntities.colliders) {
      const maxH = (c.maxY ?? 12) + 0.35;
      if (pos.y > maxH) continue;
      if (c.shape === 'cyl') {
        if (c.r < 0.7) continue; // ignore skinny poles/lamps so orbiting never jitters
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

  _enforceHeadClearance(pos, minRadius = 2.65) {
    const hx = this.player.x;
    const hy = this.player.y + 2.15;
    const hz = this.player.z;
    const dx = pos.x - hx;
    const dy = pos.y - hy;
    const dz = pos.z - hz;
    const d = Math.hypot(dx, dy, dz);
    if (d < minRadius) {
      if (d > 1e-4) {
        const s = minRadius / d;
        pos.x = hx + dx * s;
        pos.y = Math.max(this.player.y + 1.5, hy + dy * s);
        pos.z = hz + dz * s;
      } else {
        pos.z = hz + minRadius;
        pos.y = hy + 1.2;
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

  setTimeMode(mode) {
    const allowed = ['auto', 'dawn', 'day', 'dusk', 'night'];
    if (!allowed.includes(mode)) return;
    this.sound.unlock();
    this.sound.playClick();
    this.timeMode = mode;
    if (mode === 'dawn') this.dayTimeHours = 5.9;
    else if (mode === 'day') this.dayTimeHours = 12.4;
    else if (mode === 'dusk') this.dayTimeHours = 17.7;
    else if (mode === 'night') this.dayTimeHours = 22.0;
    this._lastChimeHour = Math.floor(((this.dayTimeHours % 24) + 24) % 24);
    this._nightFactor = this.cityBuilder.setDayNight(this.dayTimeHours);
    this._emitUI(true);
  }

  fastTravelToLandmark(lmIndex) {
    const city = this._currentCity();
    const lm = city?.landmarks?.[lmIndex];
    if (!lm) return;
    const key = `${city.id}:${lmIndex}`;
    if (!this.visitedLandmarks.has(key)) {
      this._showToast(`Explore ${lm.name} first to unlock fast travel there!`, 2.2);
      this._emitUI(true);
      return;
    }
    this.sound.unlock();
    this.sound.playClick();
    // Place Jeetu cleanly on the open side facing the landmark (never inside building footprint)
    const ry = lm.rotY || 0;
    const offset = Math.max(4.6, (Math.max(lm.width || 6, lm.depth || 6) * 0.5) + 2.2);
    const tx = lm.x + Math.sin(ry) * offset;
    const tz = (lm.z || 0) + Math.cos(ry) * offset;
    const bounded = this._enforceTownBounds(tx, tz, city);
    const safe = this._resolveColliders(bounded.x, bounded.z, 0.75);
    this.player.x = safe.x;
    this.player.z = safe.z;
    this.player.y = this._groundHeightAt(safe.x, safe.z);
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.yaw = Math.atan2(lm.x - safe.x, (lm.z || 0) - safe.z);
    this._snapCameraNextFrame = true;
    this._showToast(`Fast-traveled to ${lm.name}`, 1.9);
    this._emitUI(true);
  }

  travelToCity(cityId, transportMode = null) {
    const idx = STORY_CONFIG.cities.findIndex((c) => c.id === cityId);
    if (idx < 0) return;
    const fromCity = this._currentCity();
    const toCity = STORY_CONFIG.cities[idx];
    this.indoreTransportModal = false;
    this.sound.unlock();
    const modeLabel =
      transportMode === 'auto_rickshaw' || (fromCity?.id === 'jalandhar' && toCity.id === 'eastwood')
        ? 'Auto-Rickshaw along the Highway'
        : transportMode === 'bus'
        ? 'AC Express Bus along the Highway'
        : transportMode === 'train'
        ? 'BDAY EXP Scenic Train'
        : toCity.region;
    if (toCity.id !== 'test_town') {
      if (transportMode === 'auto_rickshaw' || transportMode === 'bus') {
        this.sound.playBusHorn?.() || this.sound.playClick();
      } else {
        this.sound.playTrainHorn();
      }
    } else {
      this.sound.playClick();
    }
    this.mapPeek = false;
    this.selectedMapCityId = cityId;
    this.travelBanner = {
      fromName: fromCity?.name || 'Origin',
      toName: toCity.name,
      subtitle: toCity.isSandbox
        ? 'Opening Foundation Preview · Shared Procedural Kit'
        : modeLabel,
    };
    this._travelBannerTimer = 2.1;
    this.loadCity(idx);
    this.state = GAME_STATES.PLAYING;
    this._syncMapControlsEnabled();
    this._emitUI(true);
  }

  dismissGuide() {
    this.guideMessage = null;
    this._emitUI(true);
  }

  closeMemoryPhoto() {
    this.activeMemoryPhoto = null;
    this._emitUI(true);
  }

  replayMemoryTune() {
    if (this.activeMemoryPhoto?.tuneId) {
      this.sound.unlock();
      this.sound.playPhotoTune(this.activeMemoryPhoto.tuneId);
    }
  }

  openIndoreTransportChoice() {
    this.indoreTransportModal = true;
    this._emitUI(true);
  }

  closeIndoreTransportChoice() {
    this.indoreTransportModal = false;
    this._emitUI(true);
  }

  chooseIndoreTransport(mode) {
    this.indoreTransportModal = false;
    this.travelToCity('khandwa', mode === 'bus' ? 'bus' : 'train');
  }

  _checkQuestCompletion(city) {
    const q = city?.cityQuest;
    if (!q?.steps?.length) return;
    const allDone = q.steps.every((s) => this.completedQuestSteps.has(s.id));
    if (!allDone) return;
    const flag = `quest_done_${q.id}`;
    if (this.completedQuestSteps.has(flag)) return;
    this.completedQuestSteps.add(flag);
    this.cupcakes += 6;
    this.sound.playBirthdayMelody();
    const nextHint =
      city.id === 'betma'
        ? 'Board the AC Bus on the highway to reach Indore!'
        : city.id === 'indore'
        ? 'Head to Indore Junction to pick either Bus or Train to Khandwa!'
        : city.id === 'khandwa'
        ? 'Board BDAY EXP at Khandwa Junction for the scenic train ride to Jalandhar!'
        : city.id === 'jalandhar'
        ? 'Take the Auto-Rickshaw from GT Road East straight into Eastwood Village!'
        : 'All lanterns lit! Join the gathered families at the Celebration Lawn Gazebo!';
    this.guideMessage = {
      title: `${q.title} Complete! (+6 Cupcakes)`,
      text: nextHint,
    };
    this._showToast(`${q.title} complete! (+6 Cupcakes)`, 3.6);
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
      if (city.id === 'indore' && city.transportChoice) {
        this.indoreTransportModal = true;
        this._emitUI(true);
        return;
      }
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
      const isBetma240 = this._currentCity()?.layoutStyle === 'malwa_betma_240';
      this.player.x = pondX;
      this.player.z = pondZ - (isBetma240 ? 5.55 : 4.78);
      this.player.y = isBetma240 ? 0.68 : 0.56;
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
      const isPlayZone = prox.target.lm?.type === 'play_zone';
      this.activeParkLandmark = prox.target.lm;
      this.parkRideType = isPlayZone ? 'toy_train' : 'merry';
      this.parkRideAngle = 0;
      this.state = GAME_STATES.PARK_RIDE;
      this.camYaw = isPlayZone ? 0.85 : 0.6;
      this.camPitch = isPlayZone ? 0.36 : 0.42;
      this.camDist = isPlayZone ? 11.4 : prox.target.lm?.type === 'nikku_park' ? 12.6 : 9.2;
      this._snapCameraNextFrame = true;
      this._showToast(
        isPlayZone
          ? 'All aboard! Drag to orbit while riding the Eastwood Toy Train!'
          : 'Whee! Drag to orbit while spinning on the merry-go-round!',
        2.8
      );
      if (isPlayZone && !this.completedQuestSteps.has('ew_train')) {
        this.completedQuestSteps.add('ew_train');
        this.cupcakes += 4;
        this._checkQuestCompletion(this._currentCity());
        this._saveProgress();
      }
      this._emitUI(true);
      return;
    }

    if (prox.kind === 'football') {
      this.startFootballMatch();
      return;
    }

    if (prox.kind === 'boat_ride') {
      this.startBoatRide();
      return;
    }

    if (prox.kind === 'eastwood_gate') {
      this.travelToCity(prox.target?.cityId || 'eastwood', 'auto_rickshaw');
      return;
    }

    if (prox.kind === 'temple') {
      this.sound.unlock();
      this.sound.playTempleBell();
      this.sound.startTempleMusic();
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      const lm = prox.target.lm;
      const ry = lm.rotY || 0;
      this.state = GAME_STATES.TEMPLE_PRAYER;
      this.activeTempleLandmark = lm;
      this.templeName = lm.name || 'Sacred Mandir';
      this.templeBlessingTimer = 0;
      this.templeAartiActive = false;
      this.templeAction = 'pray';
      this.templeActionTimer = 0;
      this._bellHitSoundDone = false;
      this.aartiPetalTimer = 0;
      this.jeetuRig.setGiftDish(null);
      // Walk Jeetu gracefully inside the open mandapa facing the shrine idols
      const rx0 = Math.cos(ry);
      const rz0 = -Math.sin(ry);
      this.player.x = lm.x + 1.55 * Math.sin(ry) - rx0 * 0.95;
      this.player.z = (lm.z || 0) + 1.55 * Math.cos(ry) - rz0 * 0.95;
      this.player.y = 0.26;
      this.player.vx = 0;
      this.player.vz = 0;
      this.player.yaw = ry + Math.PI - 0.14; // face inward toward the altar & idols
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
      // Place Jeetu cleanly face-to-face at ideal handoff spacing so the food plate transfer reads clearly in 3rd-person!
      const dirToPlayerX = dNow > 1e-4 ? ddX / dNow : Math.sin(npc.rotY || 0);
      const dirToPlayerZ = dNow > 1e-4 ? ddZ / dNow : Math.cos(npc.rotY || 0);
      const idealPos = this._resolveColliders(targetX + dirToPlayerX * 2.18, targetZ + dirToPlayerZ * 2.18, 0.55);
      this.player.x = idealPos.x;
      this.player.z = idealPos.z;
      this.player.y = this._groundHeightAt(this.player.x, this.player.z);
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.sound.playChestOpen();
      this._spawnBurst(targetX, 1.9, targetZ, 0xfbbf24, 10);
      this._spawnBurst(targetX, 2.0, targetZ, 0xf472b6, 6);
      this.keys = { w: false, s: false, a: false, d: false };
      this.joy = { x: 0, y: 0 };
      this.dialogue = null;
      this.state = GAME_STATES.DIALOGUE;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
      return;
    }

    this.state = GAME_STATES.DIALOGUE;
    this.dialogue = {
      npcId: npc.id,
      npcName: npc.name,
      role: npc.role,
      miniGameId: npc.miniGameId || null,
      isFootballInvite: false,
      lines: npc.dialogue,
      index: 0,
    };
    this._emitUI(true);
  }

  acceptShopGift() {
    this.sound.unlock();
    const gift = this.activeGift;
    if (!gift || this.giftHandover) return;
    this.sound.playClick();

    // Grant cupcakes + signature buff immediately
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

    // Start a visible 3D handover animation: shopkeeper hands the detailed plate across to Jeetu!
    const npcEntry = this.cityEntities.npcs.find((n) => n.data.id === gift.npcId);
    const nx = npcEntry ? npcEntry.data.x : this.player.x + 1.8;
    const nz = npcEntry ? npcEntry.data.z || 0 : this.player.z;
    const dx = this.player.x - nx;
    const dz = this.player.z - nz;
    const dist = Math.max(0.2, Math.hypot(dx, dz));
    const ux = dx / dist;
    const uz = dz / dist;
    const ny = this._groundHeightAt(nx, nz);

    if (npcEntry?.rig) {
      npcEntry.rig.setOffering?.(true);
      npcEntry.rig.setGiftVisible?.(false);
    }
    const handMesh = createGiftDishMesh(gift.dishType);
    handMesh.scale.setScalar(1.06);
    this.scene.add(handMesh);

    this.giftHandover = {
      mesh: handMesh,
      gift,
      progress: 0,
      duration: 1.15,
      startX: nx + ux * 0.92,
      startY: ny + 1.28,
      startZ: nz + uz * 0.92,
      endX: this.player.x - ux * 0.72,
      endY: this.player.y + 1.26,
      endZ: this.player.z - uz * 0.72,
    };
    this.activeGift = null;
    this._saveProgress();
    this._showToast(`${gift.npcName} is handing you ${gift.dishName}!`, 2.6);
    this._emitUI(true);
  }

  _findNearestBench(x, z) {
    const benches = this.cityBuilder?.benches || [];
    const groundBenches = benches.filter((b) => (b.groundY ?? 0) < 0.45);
    const pool = groundBenches.length ? groundBenches : benches;
    if (!pool.length) {
      return {
        x: x + 2.2,
        z: z + 1.2,
        groundY: this._groundHeightAt(x + 2.2, z + 1.2),
        seatY: this._groundHeightAt(x + 2.2, z + 1.2) + 0.51,
        yaw: 0,
        facingX: 0,
        facingZ: 1,
        length: 2.4,
        label: 'Stall Bench',
      };
    }
    let best = pool[0];
    let bestD = Infinity;
    for (const b of pool) {
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  _startBenchEat(gift) {
    const bench = this._findNearestBench(this.player.x, this.player.z);
    const reactionData = EATING_REACTIONS[gift.dishType] || EATING_REACTIONS.chai_poha;
    const seatDist = 0.02;
    const targetSeatX = bench.x + bench.facingX * seatDist;
    const targetSeatZ = bench.z + bench.facingZ * seatDist;
    const standFrontX = bench.x + bench.facingX * 1.15;
    const standFrontZ = bench.z + bench.facingZ * 1.15;

    this.jeetuRig.setGiftDish(gift.dishType);
    this.jeetuRig.setBiteStyle?.(reactionData.biteStyle, gift.dishType);
    this.jeetuRig.setHappyEating?.(true);

    this.benchEat = {
      phase: 'walk',
      gift,
      dishType: gift.dishType,
      bench,
      reactionData,
      standFrontX,
      standFrontZ,
      targetSeatX,
      targetSeatZ,
      walkTimer: 0,
      sitTimer: 0,
      eatElapsed: 0,
      reactionIdx: 0,
      reactionTimer: 0,
      lastBiteIdx: -1,
    };
    this.state = GAME_STATES.BENCH_EAT;
    this.dialogue = null;
    this.keys = { w: false, s: false, a: false, d: false };
    this.joy = { x: 0, y: 0 };
    // Start orbit camera gracefully in front-right 3/4 view so player sees sitting, sculpted hands & food cleanly
    this.camYaw = bench.yaw + 0.58;
    this.camPitch = 0.24;
    this.camDist = 3.25;
    this._showToast(`Walking to ${bench.label} to enjoy ${gift.dishName}!`, 2.6);
    this._emitUI(true);
  }

  nextBenchReaction() {
    this.sound.unlock();
    if (!this.benchEat || this.state !== GAME_STATES.BENCH_EAT) return;
    const lines = this.benchEat.reactionData?.lines || [];
    if (!lines.length) return;
    this.benchEat.reactionIdx = (this.benchEat.reactionIdx + 1) % lines.length;
    this.benchEat.reactionTimer = 0;
    this.sound.playSipBite();
    this._spawnBurst(this.player.x, this.player.y + 1.65, this.player.z, 0xfbbf24, 7);
    this._spawnBurst(this.player.x, this.player.y + 1.72, this.player.z, 0xf472b6, 5);
    this._emitUI(true);
  }

  finishBenchEat() {
    this.sound.unlock();
    this.sound.playClick();
    if (!this.benchEat) return;
    const { bench, standFrontX, standFrontZ } = this.benchEat;
    this.player.x = standFrontX;
    this.player.z = standFrontZ;
    this.player.y = this._groundHeightAt(standFrontX, standFrontZ);
    this.player.yaw = bench.yaw;
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    this.jeetuRig.setGiftDish(null);
    this.jeetuRig.setHappyEating?.(false);
    this.jeetuRig.animate(this._elapsed, 0, true, false, 'normal');
    if (this.activeNpc) this.interactedIds.add(this.activeNpc.id);
    this.activeNpc = null;
    this.benchEat = null;
    this.camDist = 11.5;
    this.camPitch = 0.34;
    this.state = GAME_STATES.PLAYING;
    this._snapCameraNextFrame = true;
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
        this._playHorn(isBus);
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
        if (lm.type === 'play_zone') {
          const ex = lm.x + 28.5;
          const ez = lm.z || 0;
          this.player.x = ex;
          this.player.z = ez;
          this.player.y = this._groundHeightAt(ex, ez);
          this.player.yaw = -Math.PI / 2;
        } else if (lm.type === 'nikku_park') {
          const ex = lm.x - 10;
          const ez = (lm.z || 0) + 3.2;
          this.player.x = ex;
          this.player.z = ez;
          this.player.y = this._groundHeightAt(ex, ez);
          this.player.yaw = 0;
        } else {
          const ry = lm.rotY || 0;
          const ex = lm.x + 5.2 * Math.sin(ry);
          const ez = (lm.z || 0) + 5.2 * Math.cos(ry);
          this.player.x = ex;
          this.player.z = ez;
          this.player.y = this._groundHeightAt(ex, ez);
          this.player.yaw = ry;
        }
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
      this.jeetuRig.setGiftDish(null);
      this.jeetuRig.animate(this._elapsed, 0, true, false, 'normal');
      this.sound.stopTempleMusic(true);
      this.activeTempleLandmark = null;
      this.templeAartiActive = false;
      this.templeAction = 'pray';
      this.templeActionTimer = 0;
      this._bellHitSoundDone = false;
      this.aartiPetalTimer = 0;
      this.state = GAME_STATES.PLAYING;
      this._snapCameraNextFrame = true;
      this._emitUI(true);
    } else if (this.state === GAME_STATES.BENCH_EAT) {
      this.finishBenchEat();
    } else if (this.state === GAME_STATES.FOOTBALL_MATCH) {
      this.exitFootballMatch();
    } else if (this.state === GAME_STATES.BOAT_RIDE) {
      this.exitBoatRide();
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
      const isBus = this._isBusCity();
      this._playHorn(isBus);
      if (!isBus) this.sound.startTrainChug();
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
    this.sound.stopTempleMusic(true);
    if (this.giftHandover?.mesh) {
      this.scene.remove(this.giftHandover.mesh);
      this.giftHandover = null;
    }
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
    this.cityArrivalMode = false;
    this.activeMiniGame = null;
    this.templeAartiActive = false;
    this.templePrasadIds.clear();
    this.templeLaddooOfferedIds.clear();
    this.templeAction = 'pray';
    this.templeActionTimer = 0;
    this._bellHitSoundDone = false;
    this.arrivalTransportType = null;
    this.football.active = false;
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
          this.state === GAME_STATES.BENCH_EAT ||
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
        this.state === GAME_STATES.BENCH_EAT ||
        this.state === GAME_STATES.PHOTO_MODE
      ) {
        this.draggingOrbit = true;
        this._camFollowVel = 0;
        this.lastPtr.x = e.clientX;
        this.lastPtr.y = e.clientY;
        this._ptrDownPos.x = e.clientX;
        this._ptrDownPos.y = e.clientY;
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
      this.camYaw -= dx * 0.0068;
      this.camPitch = Math.max(0.06, Math.min(1.34, this.camPitch + dy * 0.0058));
      this._lastManualOrbitTime = this._elapsed;
    };
    this._onPtrUp = (e) => {
      if (
        this.draggingOrbit &&
        this.state === GAME_STATES.PLAYING &&
        e &&
        Math.hypot(e.clientX - this._ptrDownPos.x, e.clientY - this._ptrDownPos.y) < 7
      ) {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const picks = this.livingWorld?.getVillagerPickables?.() || [];
        const hits = this.raycaster.intersectObjects(picks, true);
        if (hits.length > 0) {
          let obj = hits[0].object;
          while (obj && obj.userData?.villagerIndex === undefined) obj = obj.parent;
          if (obj && obj.userData?.villagerIndex !== undefined) {
            const info = this.livingWorld.pauseVillager(obj.userData.villagerIndex, this.player.x, this.player.z, 4.4);
            if (info) {
              this.sound.playClick();
              this.npcChatBubble = { name: info.name, role: info.role, text: info.line, timer: 4.4 };
              this._emitUI(true);
            }
          }
        }
      }
      this.draggingOrbit = false;
    };
    this._onWheel = (e) => {
      if (this._isMapActive()) return; // OrbitControls handles map zoom!
      const minD = this.state === GAME_STATES.BENCH_EAT ? 1.8 : 4.6;
      this.camDist = Math.max(minD, Math.min(22, this.camDist + e.deltaY * 0.012));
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
      if (!this.draggingOrbit && !backingTowardLens && this._elapsed - this._lastManualOrbitTime > 2.8) {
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
        const pc = this.sarovarPondCenter || { x: 0, z: 23.6 };
        const nearSar = city.id === 'betma' && Math.hypot(this.player.x - pc.x, this.player.z - pc.z) < 9.5;
        this.sound.playFootstep(nearSar ? 'marble' : surf);
      }
      if (!this.activeCalmZone && (this.dashTimer > 0 || horizSpeed > 9.0)) {
        this._dustAccum += dt;
        if (this._dustAccum > 0.085) {
          this._dustAccum = 0;
          this.livingWorld.spawnDustPuff(this.player.x, this.player.y, this.player.z, this.dashTimer > 0 ? 3 : 1);
        }
      }
    } else {
      this._stepAccum = 0.25;
    }

    // Periodic concentric ripples on central fountain, Betma Sarovar/Talab & Indore Khan River/Lake
    this._rippleAccum += dt;
    if (this._rippleAccum > 0.85) {
      this._rippleAccum = 0;
      if (
        city.id !== 'test_town' &&
        city.id !== 'betma' &&
        city.id !== 'indore' &&
        city.id !== 'khandwa' &&
        city.id !== 'jalandhar' &&
        city.id !== 'eastwood'
      ) {
        const fa = Math.random() * Math.PI * 2;
        const fr = 1.2 + Math.random() * 1.6;
        this.livingWorld.spawnWaterRipple(Math.cos(fa) * fr, 0.72, Math.sin(fa) * fr, 0.85);
      }
      if (city.id === 'betma') {
        const pc = this.sarovarPondCenter || { x: -60, z: -43 };
        this.livingWorld.spawnWaterRipple(
          pc.x + (Math.random() - 0.5) * 7.2,
          0.74,
          pc.z + (Math.random() - 0.5) * 7.2,
          1.3
        );
        this.livingWorld.spawnWaterRipple(
          65 + (Math.random() - 0.5) * 34,
          0.36,
          -65 + (Math.random() - 0.5) * 26,
          1.6
        );
      }
      if (city.id === 'indore') {
        this.livingWorld.spawnWaterRipple(
          (Math.random() - 0.5) * 160,
          0.16,
          -70 + (Math.random() - 0.5) * 10,
          1.7
        );
        this.livingWorld.spawnWaterRipple(
          -60 + (Math.random() - 0.5) * 44,
          0.34,
          130 + (Math.random() - 0.5) * 28,
          1.65
        );
      }
      if (city.id === 'khandwa') {
        const kunds = [[105, 0], [-105, 0], [0, 105], [0, -105]];
        const [kx, kz] = kunds[Math.floor(Math.random() * kunds.length)];
        this.livingWorld.spawnWaterRipple(
          kx + (Math.random() - 0.5) * 11,
          0.66,
          kz + (Math.random() - 0.5) * 11,
          1.45
        );
        this.livingWorld.spawnWaterRipple(
          60 + (Math.random() - 0.5) * 52,
          0.35,
          -132 + (Math.random() - 0.5) * 14,
          1.65
        );
        this.livingWorld.spawnWaterRipple(
          168 + (Math.random() - 0.5) * 54,
          0.25,
          144 + (Math.random() - 0.5) * 54,
          1.8
        );
      }
      if (city.id === 'jalandhar') {
        // Devi Talab Tank
        this.livingWorld.spawnWaterRipple(
          -70 + (Math.random() - 0.5) * 48,
          0.62,
          -80 + (Math.random() - 0.5) * 48,
          1.7
        );
        // Sodal Mandir tank
        this.livingWorld.spawnWaterRipple(
          -140 + (Math.random() - 0.5) * 14,
          0.5,
          -72 + (Math.random() - 0.5) * 10,
          1.45
        );
        // Wonderland wave pool
        this.livingWorld.spawnWaterRipple(
          -102 + (Math.random() - 0.5) * 20,
          0.5,
          147 + (Math.random() - 0.5) * 14,
          1.6
        );
      }
      if (city.id === 'eastwood') {
        const fa = Math.random() * Math.PI * 2;
        const fr = 1.6 + Math.random() * 2.2;
        this.livingWorld.spawnWaterRipple(Math.cos(fa) * fr, 0.9, -10 + Math.sin(fa) * fr, 0.9);
      }
    }

    // Gentle water splashes when walking along the Betma Sarovar water edge
    this._sarovarSplashCooldown = Math.max(0, this._sarovarSplashCooldown - dt);
    if (city.id === 'betma' && horizSpeed > 0.6 && this._sarovarSplashCooldown <= 0) {
      const pc = this.sarovarPondCenter || { x: -60, z: -43 };
      const dPond = Math.hypot(this.player.x - pc.x, this.player.z - pc.z);
      if (dPond > 4.2 && dPond < 6.8) {
        this._sarovarSplashCooldown = 0.42;
        this.livingWorld.spawnWaterRipple(this.player.x, 0.74, this.player.z, 1.45);
        this._spawnBurst(this.player.x, 0.85, this.player.z, 0xbae6fd, 4);
      }
    }

    // Update Living World (villagers, scattering pigeons, steam, petals, fireflies, sticky notes, ripples)
    this.livingWorld.update(t, dt, this.player, this.dashTimer > 0 && !this.activeCalmZone, () => {
      if (this._birdScatterCooldown <= 0) {
        this._birdScatterCooldown = 1.6;
        this.sound.playBirdScatter();
      }
    });

    // Calm Worship Zone detection (suppresses running VFX, plays soft respectful ambience, shows sign)
    let matchedCalm = null;
    for (const wz of city.worshipZones || []) {
      if (Math.hypot(this.player.x - wz.x, this.player.z - wz.z) < (wz.r || 9.5)) {
        matchedCalm = { name: wz.name, message: 'Calm Sacred Precinct · Peaceful steps' };
        break;
      }
    }
    this.activeCalmZone = matchedCalm;
    const wantCalmAudio = !!matchedCalm;
    if (wantCalmAudio !== this._calmZoneAmbientOn) {
      this._calmZoneAmbientOn = wantCalmAudio;
      this.sound.setCalmZoneAmbient?.(wantCalmAudio);
    }

    // Landmark Approach Sign + mark visited for Mini-Map fast travel
    let nearestApproach = null;
    let nearestDist = 11.5;
    (city.landmarks || []).forEach((lm, idx) => {
      const d = Math.hypot(this.player.x - lm.x, this.player.z - (lm.z || 0));
      const triggerR = Math.max(8.5, Math.max(lm.width || 6, lm.depth || 6) * 0.72 + 4.2);
      if (d < triggerR && d < nearestDist) {
        nearestDist = d;
        this.visitedLandmarks.add(`${city.id}:${idx}`);
        nearestApproach = {
          name: lm.name,
          fact: lm.fact || '',
          icon: lm.icon || 'heritage',
          isWorship: !!lm.isWorship,
        };
      }
    });
    this.activeApproachSign = nearestApproach;

    // Tick NPC one-line speech bubble timer
    if (this.npcChatBubble) {
      this.npcChatBubble.timer -= dt;
      if (this.npcChatBubble.timer <= 0) {
        this.npcChatBubble = null;
      }
    }

    // Proximity ambience context (water near Sarovar or Town Talab, park chimes near Children's Park)
    const sarC = this.sarovarPondCenter || { x: -60, z: -43 };
    const nearWater =
      city.id === 'betma' &&
      (Math.hypot(this.player.x - sarC.x, this.player.z - sarC.z) < 14 ||
        Math.hypot(this.player.x - 65, this.player.z + 65) < 28);
    const nearPark = (city.landmarks || []).some(
      (lm) =>
        (lm.type === 'childrens_park' || lm.type === 'nikku_park' || lm.type === 'play_zone') &&
        Math.hypot(this.player.x - lm.x, this.player.z - (lm.z || 0)) <
          (lm.type === 'play_zone' ? 30 : lm.type === 'nikku_park' ? 24 : 12)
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

    // Prompt 7: Indore Sarafa auto-night switch when approaching Sarafa Bazaar
    if (city.id === 'indore' && city.cityQuest?.autoNightAt && !this._autoNightDoneCities.has('indore')) {
      const an = city.cityQuest.autoNightAt;
      if (Math.hypot(this.player.x - an.x, this.player.z - an.z) < an.r && this._nightFactor < 0.55) {
        this._autoNightDoneCities.add('indore');
        this.timeMode = 'night';
        this.dayTimeHours = 22.0;
        this._nightFactor = this.cityBuilder.setDayNight(22.0);
        this._showToast('Night falls over Sarafa Bazaar! Collect Jalebi, Bhutte Ka Kees & Dahi Vada!', 3.6);
        this._emitUI(true);
      }
    }

    // Prompt 7: Hidden Floating Memory Photo pickup + unique tune
    if (city.memoryPhoto && !this.foundPhotoIds.has(city.memoryPhoto.id)) {
      const mp = city.memoryPhoto;
      if (Math.hypot(this.player.x - mp.x, this.player.z - mp.z) < 4.2) {
        this.foundPhotoIds.add(mp.id);
        this.activeMemoryPhoto = mp;
        this.cupcakes += 5;
        this.sound.unlock();
        this.sound.playPhotoTune(mp.tuneId);
        this._spawnBurst(mp.x, 2.5, mp.z, 0xfde68a, 18);
        this.cityBuilder.syncExtrasState?.(this.foundPhotoIds, this.completedQuestSteps, mp.id);
        this._saveProgress();
        if (this.foundPhotoIds.size === 5) {
          this.guideMessage = {
            title: 'All 5 Birthday Photos Found!',
            text: 'Every memory tune is unlocked! Head to the Celebration Lawn in Eastwood Village to join the families for cake cutting, lanterns, and fireworks!',
          };
        }
        this._emitUI(true);
      }
    }

    // Prompt 7: Signature City Quest steps (langar, Bhoj plate, Sarafa foods, 4 kund diyas, Talhan plane, Eastwood lanterns)
    if (city.cityQuest?.steps?.length) {
      for (const st of city.cityQuest.steps) {
        if (st.kind === 'ride') continue;
        if (this.completedQuestSteps.has(st.id)) continue;
        if (st.requires && !this.completedQuestSteps.has(st.requires)) continue;
        if (Math.hypot(this.player.x - st.x, this.player.z - st.z) < (st.r || 4.8)) {
          this.completedQuestSteps.add(st.id);
          this.cupcakes += 3;
          if (st.kind === 'diya') {
            this.diyasReleased++;
            this.sound.playTempleBell();
          } else {
            this.sound.playCupcake();
          }
          this._spawnBurst(st.x, 1.8, st.z, 0xfbbf24, 14);
          this.cityBuilder.syncExtrasState?.(this.foundPhotoIds, this.completedQuestSteps, city.memoryPhoto?.id);
          this._showToast(`Quest step done: ${st.label}! (+3 Cupcakes)`, 2.8);
          this._checkQuestCompletion(city);
          this._saveProgress();
          this._emitUI(true);
        }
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

    const safeCam = this._resolveCameraCollision(originX, originY, originZ, desiredX, desiredY, desiredZ, 0.42);
    const targetDist = Math.max(3.1, safeCam.dist ?? this.camDist);
    this._safeCamDist += (targetDist - this._safeCamDist) * Math.min(1, dt * 8.5);
    this._camTargetPos.set(safeCam.x, safeCam.y, safeCam.z);
    this._enforceHeadClearance(this._camTargetPos, 2.75);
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
          // Capture DEPARTING city's transport type BEFORE advancing cityIndex so Betma (bus) arrives in Indore by BUS!
          if (!this.arrivalTransportType) {
            this.arrivalTransportType = this._currentCity()?.transportType || 'train';
          }
          const isBus = this.arrivalTransportType === 'bus';
          this.loadCity(this.cityIndex + 1);
          const nextC = this._currentCity();
          const arrPos = isBus && nextC?.busArrivalPos ? nextC.busArrivalPos : nextC?.stationPos;
          if (arrPos) {
            this.cityArrivalMode = true;
            this.arrivalOnlyMode = false;
            this.doorAlreadyOpen = false;
            this.boardingStage = 'city_arriving';
            this.boardingTimer = 0;
            this.state = GAME_STATES.TRAIN_BOARDING;
            this.jeetuRig.root.visible = false;
            this.train.reset();
            this.bus.reset();
            const veh = isBus ? this.bus : this.train;
            veh.startArrival(arrPos);
            veh.setJeetuBoarded(true);
            this._playHorn(isBus);
            if (!isBus) this.sound.startTrainChug();
            this._snapCameraNextFrame = true;
          } else {
            this.state = GAME_STATES.PLAYING;
          }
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
      if (!this._firstFrameDone) {
        this._firstFrameDone = true;
        this._emitUI(true);
      }

      this._uiSyncAccum += dt;
      if (this._uiSyncAccum > 0.04) {
        this._uiSyncAccum = 0;
        this._emitUI(false);
      }
      return;
    }

    // Open-World 3D City rendering (pass dt for fish steering, bread crumbs, park rides & running kids!)
    if (this._travelBannerTimer > 0) {
      this._travelBannerTimer -= dt;
      if (this._travelBannerTimer <= 0) {
        this.travelBanner = null;
        this._emitUI(true);
      }
    }
    if (this.timeMode === 'auto' && !this.paused && this.state === GAME_STATES.PLAYING) {
      // Slow natural cycle: full 24h day ≈ 8 minutes (0.05 hrs/sec)
      this.dayTimeHours = (this.dayTimeHours + dt * 0.05) % 24;
      this._nightFactor = this.cityBuilder.setDayNight(this.dayTimeHours);
      const curHour = Math.floor(((this.dayTimeHours % 24) + 24) % 24);
      if (this._currentCity()?.id === 'khandwa' && curHour !== this._lastChimeHour) {
        this._lastChimeHour = curHour;
        this.sound.playClockTowerChime?.();
        this.cityBuilder.triggerClockTowerSwing?.();
        if (Math.hypot(this.player.x, this.player.z) < 75 && !this.activeCalmZone) {
          const dispH = curHour % 12 === 0 ? 12 : curHour % 12;
          this._showToast(`Ghanta Ghar chimes ${dispH}:00 across Khandwa.`, 2.8);
        }
      }
    }
    this.cityBuilder.kit?.update?.(t);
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
      const isHandover = !!this.giftHandover;
      const isOfferingNow = !!this.activeGift || isHandover;

      // Advance live 3D food plate handover arc from shopkeeper's hands straight into Jeetu's hands!
      if (this.giftHandover) {
        const ho = this.giftHandover;
        ho.progress = Math.min(1, ho.progress + dt / ho.duration);
        const e = 1 - Math.pow(1 - ho.progress, 3); // smooth ease-out
        const hx = ho.startX + (ho.endX - ho.startX) * e;
        const hz = ho.startZ + (ho.endZ - ho.startZ) * e;
        const hy = ho.startY + (ho.endY - ho.startY) * e + Math.sin(e * Math.PI) * 0.2;
        ho.mesh.position.set(hx, hy, hz);
        ho.mesh.rotation.y += dt * 0.6;
        if (Math.random() < dt * 10) {
          this._spawnBurst(hx, hy + 0.14, hz, 0xfbbf24, 1);
        }
        if (ho.progress >= 1) {
          this.scene.remove(ho.mesh);
          const gift = ho.gift;
          this.giftHandover = null;
          const npcEntry = this.cityEntities.npcs.find((n) => n.data.id === gift.npcId);
          if (npcEntry?.rig) {
            npcEntry.rig.setOffering?.(false);
            npcEntry.rig.setGiftVisible?.(false);
          }
          this.jeetuRig.setGiftDish(gift.dishType);
          this.giftHoldTimer = 4.6;
          this.eatTimer = 2.8;
          this.sound.playSipBite();
          this._spawnBurst(this.player.x, this.player.y + 1.55, this.player.z, 0xfbbf24, 12);
          this._spawnBurst(this.player.x, this.player.y + 1.65, this.player.z, 0xf472b6, 8);
          this._showToast(`Received ${gift.dishName} from Jaiuu! +${gift.bonusCupcakes} Cupcakes`, 3.4);

          const npc = this.activeNpc;
          if (npc) this.interactedIds.add(npc.id);
          // If this is an eatable dish, walk straight over to the nearest stall bench, sit down & savor it!
          if (EATING_REACTIONS[gift.dishType]) {
            this._startBenchEat(gift);
            return;
          }
          if (npc && npc.dialogue?.length) {
            this.dialogue = {
              npcId: npc.id,
              npcName: npc.name,
              role: npc.role,
              miniGameId: null, // Never pop up a mini-game right after receiving eatables/gifts!
              fromGift: true,
              isFootballInvite: false,
              lines: npc.dialogue,
              index: 0,
            };
            this.state = GAME_STATES.DIALOGUE;
          } else {
            this.activeNpc = null;
            this.dialogue = null;
            this.state = GAME_STATES.PLAYING;
          }
          this._emitUI(true);
        }
      }

      this.jeetuRig.setTalking?.(jeetuTalking, t);
      const jeetuDlgPose = isHandover
        ? 'receive_gift'
        : this.eatTimer > 0 && !this.activeGift
        ? 'eat_sip'
        : this.giftHoldTimer > 0 && !this.activeGift
        ? 'gift_hold'
        : 'normal';
      this.jeetuRig.animate(t, 0, true, false, jeetuDlgPose);
      this.cityEntities.npcs.forEach((n) => {
        if (n.rig.setOffering) {
          n.rig.setOffering(isOfferingNow && this.activeNpc?.id === n.data.id);
        }
        if (n.rig.setTalking) {
          n.rig.setTalking(
            (isOfferingNow && this.activeNpc?.id === n.data.id) ||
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

      // Turn Jeetu and NPC to cleanly face each other during conversation & handover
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

      // Cinematic side-three-quarter 3rd-person POV framing BOTH shopkeeper, Jeetu & the food plate cleanly!
      const mx = (this.player.x + tx) * 0.5;
      const mz = (this.player.z + tz) * 0.5;
      const my = Math.max(this.player.y, ty);
      const perpX = -dirZ;
      const perpZ = dirX;
      let side = 1;
      const testDist = isOfferingNow
        ? Math.max(3.15, Math.min(3.85, dist * 0.72 + 1.9))
        : Math.max(3.9, Math.min(5.2, dist * 0.95 + 2.5));
      if (
        this._isPointInCollider(mx + perpX * testDist, my + 2.15, mz + perpZ * testDist, 0.5) &&
        !this._isPointInCollider(mx - perpX * testDist, my + 2.15, mz - perpZ * testDist, 0.5)
      ) {
        side = -1;
      }
      const safeDlg = this._resolveCameraCollision(
        mx,
        my + 1.62,
        mz,
        mx + perpX * side * testDist,
        my + (isOfferingNow ? 2.02 : 2.2),
        mz + perpZ * side * testDist,
        0.42
      );
      this._camTargetPos.set(safeDlg.x, safeDlg.y, safeDlg.z);
      this._camLookAt.set(mx, my + (isOfferingNow ? 1.38 : 1.55), mz);
    } else if (this.state === GAME_STATES.TICKET_COUNTER) {
      this.footsteps.update(t, this.player, null, null, false);
      this.jeetuRig.animate(t, 0, true);
      const sp = this._currentCity().stationPos || { x: 10, z: -30 };
      const counterX = sp.x - 1.6;
      const counterZ = sp.z + 2.74;
      this.player.x = counterX;
      this.player.z = sp.z + 1.25;
      this.player.y = 0.85;
      this.player.yaw = 0; // Face clerk south (+Z)
      this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.jeetuRig.root.rotation.y = 0;
      // Backed slightly further to frame Jeetu + Ticket Clerk beneath the soaring raised ticket counter ceiling
      this._camTargetPos.set(counterX + 2.55, 2.55, sp.z - 0.15);
      this._camLookAt.set(counterX - 0.05, 2.9, counterZ);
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
      if (lm.type === 'play_zone') {
        const ang = t * 0.42 - 0.2;
        const rx = 21.5;
        const rz = 15.5;
        const tx = lm.x + Math.cos(ang) * rx;
        const tz = (lm.z || 0) + Math.sin(ang) * rz;
        const dx = -Math.sin(ang) * rx;
        const dz = Math.cos(ang) * rz;
        this.jeetuRig.root.position.set(tx, 1.38, tz);
        this.jeetuRig.root.rotation.y = Math.atan2(dx, dz);
        this.jeetuRig.animate(t, 0, true, false, 'park_ride');
        const sinP = Math.sin(this.camPitch);
        const cosP = Math.cos(this.camPitch);
        const desiredX = tx + Math.sin(this.camYaw) * cosP * this.camDist;
        const desiredY = Math.max(3.6, 2.8 + sinP * this.camDist);
        const desiredZ = tz + Math.cos(this.camYaw) * cosP * this.camDist;
        this._camTargetPos.set(desiredX, desiredY, desiredZ);
        this._camLookAt.set(tx, 1.95, tz);
      } else {
        const ry = lm.rotY || 0;
        const isNikku = lm.type === 'nikku_park';
        const mgrX = isNikku ? lm.x - 10 : lm.x + 0.2 * Math.cos(ry) - 0.3 * Math.sin(ry);
        const mgrZ = isNikku ? (lm.z || 0) - 4 : (lm.z || 0) - 0.2 * Math.sin(ry) - 0.3 * Math.cos(ry);
        this.parkRideAngle = isNikku ? -t * 0.85 : t * 1.15;
        if (!isNikku && this.parkRideType === 'swing') {
          const sw = Math.sin(t * 2.1) * 0.48;
          this.jeetuRig.root.position.set(mgrX + 2.15, 0.9 + Math.abs(Math.sin(t * 2.1)) * 0.55, mgrZ - 2.7 + Math.sin(sw) * 1.85);
          this.jeetuRig.root.rotation.y = ry;
          this.jeetuRig.animate(t, 0, true, false, 'park_ride');
        } else if (!isNikku && this.parkRideType === 'seesaw') {
          const ss = Math.sin(t * 1.8) * 0.28;
          this.jeetuRig.root.position.set(mgrX - 4.4, 1.05 + Math.sin(ss) * 1.45, mgrZ + 2.5);
          this.jeetuRig.root.rotation.y = Math.PI / 2;
          this.jeetuRig.animate(t, 0, true, false, 'park_ride');
        } else {
          const rSeat = isNikku ? 3.6 : 1.15;
          const seatY = isNikku ? 1.56 : 0.56;
          const sx = mgrX + Math.cos(this.parkRideAngle) * rSeat;
          const sz = mgrZ + Math.sin(this.parkRideAngle) * rSeat;
          this.jeetuRig.root.position.set(sx, seatY, sz);
          this.jeetuRig.root.rotation.y = Math.atan2(mgrX - sx, mgrZ - sz);
          this.jeetuRig.animate(t, 0, true, false, 'park_ride');
        }
        const sinP = Math.sin(this.camPitch);
        const cosP = Math.cos(this.camPitch);
        const desiredX = mgrX + Math.sin(this.camYaw) * cosP * this.camDist;
        const desiredY = Math.max(isNikku ? 3.2 : 2.2, (isNikku ? 2.6 : 1.8) + sinP * this.camDist);
        const desiredZ = mgrZ + Math.cos(this.camYaw) * cosP * this.camDist;
        const safePark = this._resolveCameraCollision(mgrX, isNikku ? 2.6 : 1.8, mgrZ, desiredX, desiredY, desiredZ, 0.72);
        this._camTargetPos.set(safePark.x, safePark.y, safePark.z);
        this._camLookAt.set(mgrX, isNikku ? 2.1 : 1.35, mgrZ);
      }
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
    } else if (this.state === GAME_STATES.FOOTBALL_MATCH) {
      this._updateFootballMatch(dt, t);
    } else if (this.state === GAME_STATES.BOAT_RIDE) {
      this._updateBoatRide(dt, t);
    } else if (this.state === GAME_STATES.BENCH_EAT && this.benchEat) {
      this.footsteps.update(t, this.player, null, null, false);
      this.livingWorld.update(t, dt, null, false, null);
      this.cityEntities.npcs.forEach((n) => {
        if (n.rig.setWaving) n.rig.setWaving(false);
        n.rig.animate(t);
      });
      if (this.cityEntities.cowActor) this.cityEntities.cowActor.animate(t, 0, 0.08, false);

      const be = this.benchEat;
      const b = be.bench;
      if (be.phase === 'walk') {
        be.walkTimer += dt;
        const dx = be.standFrontX - this.player.x;
        const dz = be.standFrontZ - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14 && be.walkTimer < 5.5) {
          const step = Math.min(dist, dt * 3.85);
          this.player.x += (dx / dist) * step;
          this.player.z += (dz / dist) * step;
          this.player.y = this._groundHeightAt(this.player.x, this.player.z);
          this.player.yaw = Math.atan2(dx, dz);
          this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
          this.jeetuRig.root.rotation.y = this.player.yaw;
          this.jeetuRig.animate(t, 4.2, true, false, 'bench_eat_walk');
        } else {
          be.phase = 'sit';
          be.sitTimer = 0;
          this._emitUI(true);
        }
        // Smooth side-rear 3rd-person tracking camera during walk to bench
        this._camTargetPos.set(
          this.player.x + Math.sin(this.camYaw) * 4.4,
          this.player.y + 2.35,
          this.player.z + Math.cos(this.camYaw) * 4.4
        );
        this._camLookAt.set(this.player.x, this.player.y + 1.32, this.player.z);
      } else if (be.phase === 'sit') {
        be.sitTimer += dt;
        const u = Math.min(1, be.sitTimer / 0.55);
        const e = u * u * (3 - 2 * u);
        this.player.x = be.standFrontX + (be.targetSeatX - be.standFrontX) * e;
        this.player.z = be.standFrontZ + (be.targetSeatZ - be.standFrontZ) * e;
        const baseY = b.groundY ?? this._groundHeightAt(be.targetSeatX, be.targetSeatZ);
        this.player.y = baseY + 0.02;
        this.player.yaw = b.yaw;
        this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
        this.jeetuRig.root.rotation.y = this.player.yaw;
        this.jeetuRig.animate(t, 0, true, false, 'bench_eat');
        if (u >= 1) {
          be.phase = 'eat';
          be.eatElapsed = 0;
          this.sound.playSipBite();
          this._spawnBurst(this.player.x, this.player.y + 1.65, this.player.z, 0xfbbf24, 9);
          this._emitUI(true);
        }
        const cosP = Math.cos(this.camPitch);
        const sinP = Math.sin(this.camPitch);
        this._camTargetPos.set(
          this.player.x + Math.sin(this.camYaw) * cosP * this.camDist,
          this.player.y + 1.18 + sinP * this.camDist,
          this.player.z + Math.cos(this.camYaw) * cosP * this.camDist
        );
        this._camLookAt.set(this.player.x, this.player.y + 1.08, this.player.z);
      } else {
        // 'eat' phase: cozy close-up orbitable view of Jeetu sitting on bench savoring every bite!
        be.eatElapsed += dt;
        be.reactionTimer += dt;
        const biteIdx = Math.floor((t * 0.38));
        if (biteIdx !== be.lastBiteIdx) {
          be.lastBiteIdx = biteIdx;
          this.sound.playSipBite();
          this._spawnBurst(this.player.x, this.player.y + 1.62, this.player.z, 0xfbbf24, 5);
          if (Math.random() > 0.45) {
            this._spawnBurst(this.player.x, this.player.y + 1.72, this.player.z, 0xf472b6, 4);
          }
        }
        if (be.reactionTimer >= 4.2) {
          be.reactionTimer = 0;
          const lines = be.reactionData?.lines || [];
          if (lines.length) {
            be.reactionIdx = (be.reactionIdx + 1) % lines.length;
            this._emitUI(true);
          }
        }
        this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
        this.jeetuRig.root.rotation.y = b.yaw;
        this.jeetuRig.animate(t, 0, true, false, 'bench_eat');

        // Orbit smoothly around seated Jeetu (allows user to drag & zoom up close to inspect hands/palms/food!)
        const dist = Math.max(1.85, Math.min(6.0, this.camDist));
        const pitch = Math.max(0.08, Math.min(0.95, this.camPitch));
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const cx = this.player.x + Math.sin(this.camYaw) * cosP * dist;
        const cy = Math.max(this.player.y + 0.55, this.player.y + 1.05 + sinP * dist);
        const cz = this.player.z + Math.cos(this.camYaw) * cosP * dist;
        const safeEat = this._resolveCameraCollision(this.player.x, this.player.y + 1.12, this.player.z, cx, cy, cz, 0.35);
        this._camTargetPos.set(safeEat.x, safeEat.y, safeEat.z);
        this._camLookAt.set(
          this.player.x + b.facingX * 0.22,
          this.player.y + 1.06,
          this.player.z + b.facingZ * 0.22
        );
      }
    } else if (this.state === GAME_STATES.TEMPLE_PRAYER) {
      this.footsteps.update(t, this.player, null, null, false);
      this.livingWorld.update(t, dt, null, false, null);
      if (this.templeActionTimer > 0) {
        this.templeActionTimer = Math.max(0, this.templeActionTimer - dt);
        if (this.templeAction === 'bell' && !this._bellHitSoundDone && this.templeActionTimer <= 1.37) {
          this._bellHitSoundDone = true;
          this.sound.playTempleBell();
          this.cityBuilder.ringTempleBell(this.activeTempleLandmark?.type);
          const lmB = this.activeTempleLandmark;
          if (lmB) {
            const ryy = lmB.rotY || 0;
            this._spawnBurst(lmB.x + 2.65 * Math.sin(ryy), 3.15, (lmB.z || 0) + 2.65 * Math.cos(ryy), 0xfacc15, 12);
          }
        }
        if (this.templeActionTimer <= 0) {
          this.templeAction = 'pray';
          this.jeetuRig.setGiftDish(null);
        }
      }
      const templePose =
        this.templeAction === 'bell'
          ? 'ring_bell'
          : this.templeAction === 'aarti'
          ? 'wave_aarti'
          : this.templeAction === 'laddoo'
          ? 'offer_laddoo'
          : 'pray';
      this.jeetuRig.animate(t, 0, true, false, templePose);
      this.templeBlessingTimer += dt;
      if (this.aartiPetalTimer > 0) {
        this.aartiPetalTimer = Math.max(0, this.aartiPetalTimer - dt);
        if (this.aartiPetalTimer === 0) this.templeAartiActive = false;
      }
      const lm = this.activeTempleLandmark || { x: -29, z: 2, rotY: Math.atan2(29, -2) };
      const ry = lm.rotY || 0;
      const fx = Math.sin(ry);
      const fz = Math.cos(ry);
      const rx = Math.cos(ry);
      const rz = -Math.sin(ry);
      // Gentle marigold / golden blessing petal shower above Jeetu & altar (extra lush during Aarti/Laddoo!)
      const petalInterval = this.templeAartiActive || this.templeAction === 'laddoo' ? 0.14 : 0.48;
      if (this.templeBlessingTimer > petalInterval) {
        this.templeBlessingTimer = 0;
        const pColor =
          this.templeAction === 'laddoo'
            ? Math.random() > 0.5
              ? 0xf97316
              : 0xfde047
            : this.templeAartiActive
            ? Math.random() > 0.45
              ? 0xf472b6
              : 0xf59e0b
            : Math.random() > 0.5
            ? 0xf59e0b
            : 0xfacc15;
        this._spawnBurst(
          lm.x + (Math.random() - 0.5) * 2.4,
          4.9,
          (lm.z || 0) + (Math.random() - 0.5) * 1.8,
          pColor,
          this.templeAartiActive || this.templeAction === 'laddoo' ? 5 : 3
        );
      }
      // 3RD-PERSON POV FROM BACKSIDE: Positioned behind Jeetu inside the open mandapa looking inward
      // past her back toward the ceiling-hanging bell, clockwise aarti flame, laddoo offering & shrine idols!
      if (this.templeAction === 'bell') {
        this._camTargetPos.set(lm.x + fx * 5.45 + rx * 0.85, 2.38, (lm.z || 0) + fz * 5.45 + rz * 0.85);
        this._camLookAt.set(lm.x + fx * 1.85, 2.68, (lm.z || 0) + fz * 1.85);
      } else if (this.templeAction === 'aarti') {
        this._camTargetPos.set(lm.x + fx * 4.85 + rx * 0.72, 2.48, (lm.z || 0) + fz * 4.85 + rz * 0.72);
        this._camLookAt.set(lm.x - fx * 1.5, 2.35, (lm.z || 0) - fz * 1.5);
      } else if (this.templeAction === 'laddoo') {
        this._camTargetPos.set(lm.x + fx * 4.55 + rx * 0.65, 2.35, (lm.z || 0) + fz * 4.55 + rz * 0.65);
        this._camLookAt.set(lm.x - fx * 1.4 - rx * 0.2, 2.08, (lm.z || 0) - fz * 1.4 - rz * 0.2);
      } else {
        this._camTargetPos.set(lm.x + fx * 5.25 - rx * 0.15, 2.55, (lm.z || 0) + fz * 5.25 - rz * 0.15);
        this._camLookAt.set(lm.x - fx * 1.8, 2.25, (lm.z || 0) - fz * 1.8);
      }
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
      const isBus = this.cityArrivalMode ? this._arrivalIsBus() : this._isBusCity();
      const veh = isBus ? this.bus : this.train;
      const sp = this._stationOrArrivalPos();
      const res = veh.update(dt, t);
      this.boardingTimer += dt;

      if (this.boardingStage === 'city_arriving') {
        // 3rd-person POV tracking the EXACT departing bus/train emerging into the new city!
        const vx = veh.group.position.x;
        this._camTargetPos.set(vx - 11.5, isBus ? 4.4 : 5.1, sp.z + (isBus ? 6.2 : 7.0));
        this._camLookAt.set(vx + 5.5, isBus ? 2.2 : 2.5, sp.z - (isBus ? 8.3 : 8.5));
        if (res.phase === 'boarding') {
          this.boardingDoor = veh.getDoorWorldPos();
          this.boardingStage = 'city_door_open';
          this.boardingTimer = 0;
          this.sound.stopTrainChug();
          this.sound.playStationChime();
          this._snapCameraNextFrame = true;
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'city_door_open') {
        const k = Math.min(1, this.boardingTimer / 0.72);
        veh.setDoorOpen(k);
        this._camTargetPos.set(this.boardingDoor.x + 4.8, 3.2, sp.z + 2.4);
        this._camLookAt.set(this.boardingDoor.x - 0.1, 2.05, this.boardingDoor.stepZ);
        if (k >= 1) {
          veh.setJeetuBoarded(false);
          this.jeetuRig.root.visible = true;
          this.player.x = this.boardingDoor.x;
          this.player.z = this.boardingDoor.stepZ - 0.25;
          this.player.y = isBus ? 0.92 : 1.15;
          this.player.yaw = 0;
          this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
          this.jeetuRig.root.rotation.y = 0;
          this.boardingStage = 'city_walk_out';
          this.boardingTimer = 0;
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'city_walk_out') {
        const destZ = sp.z + 2.8;
        const step = Math.min(Math.max(0, destZ - this.player.z), 4.6 * dt);
        this.player.z += step;
        const kPlat = Math.min(1, this.boardingTimer / 1.45);
        this.player.y = (1 - kPlat) * (isBus ? 0.85 : 1.05) + kPlat * this._groundHeightAt(this.player.x, this.player.z);
        this.player.yaw = 0;
        this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
        this.jeetuRig.root.rotation.y = 0;
        this.jeetuRig.animate(t, 4.6, true);
        if (this.cow.joined && this.cityEntities.cowActor) {
          this.cow.x = this.player.x - 2.9;
          this.cow.z = this.player.z - 0.9;
          this.cityEntities.cowActor.root.position.set(this.cow.x, this._groundHeightAt(this.cow.x, this.cow.z), this.cow.z);
          this.cityEntities.cowActor.root.rotation.y = 0.2;
          this.cityEntities.cowActor.animate(t, 2.2, 0.14, false);
        }
        this._camTargetPos.set(this.player.x + 4.4, 3.3, this.player.z + 4.8);
        this._camLookAt.set(this.player.x, this.player.y + 1.5, this.player.z - 1.2);
        if (this.player.z >= destZ - 0.15 || this.boardingTimer > 2.2) {
          veh.setDoorOpen(0);
          this.cityArrivalMode = false;
          this.boardingStage = 'idle';
          this.state = GAME_STATES.PLAYING;
          const city = this._currentCity();
          this._showToast(`Welcome to ${city.name}! Explore the city!`, 3.4);
          this._snapCameraNextFrame = true;
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'arriving') {
        // Stand cleanly on north edge of Platform 1 looking west toward the mountain tunnel portal
        const camX = isBus ? sp.x + 12.2 : sp.x + 17.5;
        const camY = isBus ? 3.15 : 3.3;
        const camZ = isBus ? sp.z - 2.9 : sp.z - 2.7;
        const lookX = isBus
          ? Math.min(sp.x + 3.0, Math.max(sp.x - 42, veh.group.position.x + 4.0))
          : Math.min(sp.x + 11.5, Math.max(sp.x - 50, veh.group.position.x + 2.5));
        this._camTargetPos.set(camX, camY, camZ);
        this._camLookAt.set(lookX, isBus ? 2.35 : 2.6, sp.z - (isBus ? 8.3 : 8.5));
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
          this._playHorn(isBus); // First horn blast (distinct bus vs train!)
          if (!isBus) this.sound.startTrainChug();
          veh.startDeparture();
          this._emitUI(true);
        }
      } else if (this.boardingStage === 'departing') {
        // Second horn blast shortly after rolling begins
        if (!this.boardingHornSecondDone && this.boardingTimer > 0.65) {
          this.boardingHornSecondDone = true;
          this._playHorn(isBus);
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
            this.arrivalTransportType = this._currentCity()?.transportType || 'train';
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
      const gz = city.finaleGazebo || { x: 0, z: -100 };
      if (this.cityEntities.jaiuuActor) {
        this.cityEntities.jaiuuActor.root.position.set(gz.x + 1.2, 0.48, gz.z);
        this.cityEntities.jaiuuActor.animate(t, true, false);
      }
      this.jeetuRig.root.position.set(gz.x - 3.4, 0.48, gz.z);
      this.jeetuRig.root.rotation.y = Math.PI / 2;
      this.jeetuRig.animate(t, 0, true);
      this._camTargetPos.set(gz.x, 4.8, gz.z + 12.4);
      this._camLookAt.set(gz.x, 2.2, gz.z);
    } else if (this.state === GAME_STATES.FINALE_HUG) {
      const gz = city.finaleGazebo || { x: 0, z: -100 };
      this.hugTimer -= dt;
      this.jeetuRig.root.position.set(gz.x - 0.35, 0.48, gz.z);
      this.jeetuRig.root.rotation.y = Math.PI / 2;
      this.jeetuRig.animate(t, 0, true, true);
      if (this.cityEntities.jaiuuActor) {
        this.cityEntities.jaiuuActor.root.position.set(gz.x + 0.35, 0.48, gz.z);
        this.cityEntities.jaiuuActor.animate(t, false, true);
      }
      this._camTargetPos.set(gz.x, 2.8, gz.z + 7.6);
      this._camLookAt.set(gz.x, 2.0, gz.z);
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
      const gz = city.finaleGazebo || { x: 0, z: -100 };
      this.finale.showCake(true);
      const orbit = this.state === GAME_STATES.FINALE_SCRAPBOOK ? Math.sin(t * 0.4) * 2.5 : 0;
      this._camTargetPos.set(gz.x + orbit, 5.2, gz.z + 7.4);
      this._camLookAt.set(gz.x, 3.6, gz.z);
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
    // Final bulletproof safety clamp: never enter solid building walls OR clip into Jeetu's upper head!
    const isInteriorShot = this.state === GAME_STATES.TRAIN_BOARDING && this.boardingStage === 'sit_window';
    if (!isInteriorShot && this.state !== GAME_STATES.TICKET_COUNTER) {
      this._ejectCameraFromColliders(this.camera.position, 0.42);
      if (this.state === GAME_STATES.PLAYING) {
        this._enforceHeadClearance(this.camera.position, 2.75);
      } else if (this.state === GAME_STATES.PHOTO_MODE) {
        this._enforceHeadClearance(this.camera.position, 1.85);
      }
    }
    this.camera.lookAt(this._camLookAt);

    if (this.state === GAME_STATES.TRAIN_BOARDING && this.boardingStage === 'window_ride') {
      this.renderer.render(this.scenicScene, this.scenicCamera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    if (!this._firstFrameDone) {
      this._firstFrameDone = true;
      this._emitUI(true);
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
      isCityArriving: this.cityArrivalMode,
      arrivalIsBus: this.cityArrivalMode ? this._arrivalIsBus() : this._isBusCity(),
      bootReady: this._firstFrameDone,
      activeMiniGame: this.activeMiniGame,
      templeAartiActive: this.templeAartiActive,
      templeAction: this.templeAction,
      templePrasadClaimed: this.activeTempleLandmark
        ? this.templePrasadIds.has(`${city.id}_${this.activeTempleLandmark.type}`)
        : false,
      templeLaddooOffered: this.activeTempleLandmark
        ? this.templeLaddooOfferedIds.has(`${city.id}_${this.activeTempleLandmark.type}_laddoo`)
        : false,
      footballHud: {
        goals: this.football.goals,
        timer: Math.ceil(this.football.timer),
        goalFlash: this.football.goalFlash > 0,
      },
      boatHud: {
        cupcakesCollected: this.boatRide.cupcakesCollected,
        totalCupcakes: this.boatRide.totalCupcakes,
        reachedIsland: this.boatRide.reachedIsland,
      },
      sarovarMode: this.sarovarMode,
      benchEat: this.benchEat
        ? {
            phase: this.benchEat.phase,
            dishType: this.benchEat.dishType,
            dishName: this.benchEat.gift?.dishName || this.benchEat.reactionData?.title,
            shopName: this.benchEat.gift?.shopName || 'Street Stall',
            bonusCupcakes: this.benchEat.gift?.bonusCupcakes || 3,
            benchLabel: this.benchEat.bench?.label || 'Stall Bench',
            reactionMood:
              this.benchEat.reactionData?.lines?.[this.benchEat.reactionIdx]?.mood || 'Tasty!',
            reactionText:
              this.benchEat.reactionData?.lines?.[this.benchEat.reactionIdx]?.text ||
              '“Mmm, this tastes amazing!”',
          }
        : null,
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
            landmarks: (city.landmarks || []).map((lm, idx) => ({
              idx,
              name: lm.name,
              x: lm.x,
              z: lm.z || 0,
              type: lm.type,
              icon: lm.icon || 'heritage',
              isWorship: !!lm.isWorship,
              visited: this.visitedLandmarks.has(`${city.id}:${idx}`),
            })),
          }
        : null,
      timeMode: this.timeMode,
      dayTimeHours: this.dayTimeHours,
      activeApproachSign: this.activeApproachSign,
      activeCalmZone: this.activeCalmZone,
      npcChatBubble: this.npcChatBubble,
      travelBanner: this.travelBanner,
      foundPhotoIds: Array.from(this.foundPhotoIds),
      photosFound: this.foundPhotoIds.size,
      photosTotal: 5,
      activeMemoryPhoto: this.activeMemoryPhoto,
      guideMessage: this.guideMessage,
      indoreTransportModal: this.indoreTransportModal,
      cityQuestState: city.cityQuest
        ? {
            id: city.cityQuest.id,
            title: city.cityQuest.title,
            summary: city.cityQuest.summary,
            steps: city.cityQuest.steps.map((s) => ({
              id: s.id,
              label: s.label,
              done: this.completedQuestSteps.has(s.id),
            })),
            doneCount: city.cityQuest.steps.filter((s) => this.completedQuestSteps.has(s.id)).length,
            totalCount: city.cityQuest.steps.length,
          }
        : null,
      allCities: STORY_CONFIG.cities.map((c) => ({ id: c.id, name: c.name, region: c.region, isSandbox: !!c.isSandbox })),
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
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored);
    this.mapControls.dispose();
    this.footsteps?.dispose();
    this.livingWorld?.dispose();
    this.sound.dispose();
    this.textures.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
