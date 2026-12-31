import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createJeetuRig, createCowRig, createJaiuuRig, createNPCRig } from '../scenes/Characters.js';
import { PBRMaterialLibrary } from './pbrTextures.js';
import { VenueBuilder } from './VenueBuilder.js';
import { MysteryAudio } from './MysteryAudio.js';
import { M_STATES, CHAPTERS, ZONES, CLUES, NPC_DIALOGUES, FINALE_EXCHANGE, FRIENDS_CAST, DEDUCTION_PAIRS, BIRTHDAY_CARD, GOLDEN_STAMPS, WARDROBE_PALETTES, SCENIC_BENCHES } from './storyData.js';
import { ARMORY_WEAPONS, buildDetailedWeapon, buildJeetuArmPair } from './ArmoryBuilder.js';
import { BIRTHDAY_BOOKS, STORE_GIFTS } from './StoreDetailsBuilder.js';
import { RANGE_MILESTONES, getRangeProgress } from './rangeCard.js';
import { AsiaAssetsManager } from './AsiaAssetsManager.js';
import { LittleTokyoBuilder } from './LittleTokyoBuilder.js';
import { InterCityTransitBuilder, TRAM_STOPS } from './InterCityTransitBuilder.js';
import { CityTrafficBuilder } from './CityTrafficBuilder.js';
import { GrandCityArchitect, POSTCARD_VIEWPOINTS } from './GrandCityArchitect.js';
import { YggdrasilWorldTree, WISH_ALTAR_POS } from './YggdrasilWorldTree.js';
import { HanumanAudio } from './HanumanAudio.js';
import { GP_CROSSING_GATES } from './GrandPrixBuilder.js';
import {
  RailwaySpaceBuilder,
  PLATFORM_BOARD_POS,
  TRACK_X,
} from './RailwaySpaceBuilder.js';
import { ASGARD_CAMERA_PRESETS } from './asgard/AsgardRealm.js';

const SAVE_KEY = 'jeetu_birthday_case_save_v2';

// Pre-allocated math helpers to keep the render loop GC-free
const _camDesired = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _skyTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _daySky = new THREE.Color(0x8cc2eb);
const _sunSky = new THREE.Color(0xe5986b);
const _nitSky = new THREE.Color(0x162238);
const _daySun = new THREE.Color(0xfff4de);
const _sunsetSun = new THREE.Color(0xffb36b);
const _nightSun = new THREE.Color(0x8ab0e6);
const _dayHemi = new THREE.Color(0xb8dcfa);
const _sunsetHemi = new THREE.Color(0xf2aa82);
const _nightHemi = new THREE.Color(0x4f6d9e);

function detectSoftwareWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class MysteryEngine {
  constructor(canvas, onSnapshot) {
    this.canvas = canvas;
    this.onSnapshot = onSnapshot;
    this.isSoftwareGl = detectSoftwareWebGL();
    this._disposed = false;
    this._externalPaused = false;
    this._frameId = 0;
    this._lastTime = performance.now();
    this._elapsed = 0;

    // Settings & persisted progress
    this.settings = {
      quality: 'cinema', // 'cinema' | 'balanced'
      masterVol: 0.85,
      musicVol: 0.55,
      ambienceVol: 0.65,
      sfxVol: 0.78,
      mouseSens: 1.0,
      steerSens: 1.0,
      reducedMotion: false,
      subtitleSize: 'md',
    };
    this._loadSave();

    // Core story state
    this.state = M_STATES.TITLE;
    this.chapterId = this.chapterId || 'prologue';
    this.zoneId = this.zoneId || 'street';
    this.inspectedClues = this.inspectedClues || new Set();
    this.talkedNpcs = this.talkedNpcs || new Set();
    this.flags = this.flags || {
      hasNotebook: false,
      kitchenContradictionSolved: false,
      cowMet: false,
      hasSilverKey: false,
      prepSolved: false,
      finaleComplete: false,
    };
    this.timelineEntries = this.timelineEntries || [];
    this.envelopeOpened = this.envelopeOpened ?? false;
    this.puzzles = this.puzzles || {
      receiptAssembled: false,
      chillerUnlocked: false,
      cctvScrubbed: false,
    };
    this.favors = this.favors || {
      bellRings: 0,
      hasEspresso: false,
      espressoDelivered: false,
      hasApple: false,
      appleGiven: false,
    };
    this.deductionLinks = this.deductionLinks || [];
    this.photoFrames = this.photoFrames || [];
    this.collectedStamps = this.collectedStamps || [];
    this.wardrobe = this.wardrobe || { paletteId: 'berry', hat: 'bow', holdingGelato: false };
    this.trackStars = this.trackStars || new Set();
    this.bestLapMs = this.bestLapMs ?? null;
    this.trackQuestComplete = Boolean(this.trackQuestComplete);
    this.trackLiveryOn = Boolean(this.trackLiveryOn);
    this.lapRunning = false;
    this.lapStartMs = 0;
    this.currentLapMs = 0;
    this.nextCheckpoint = 0;
    this.boostTimer = 0;
    this.manualBoostHeld = false;
    this.sprintHeld = false;
    this._lastBoostPadId = '';
    this._countdownTimer = 0;
    this._countdownStep = 0;
    this._goGreenTimer = 0;
    this._curGhost = [];
    this._bestGhost = null;
    this._ghostSampleTimer = 0;
    this._curSplits = [null, null, null];
    this._bestSplits = [null, null, null];
    this.sectorDeltaMs = null;
    this._skidTimer = 0;
    this._cheerCooldown = 0;
    this._lastShadowX = 9999;
    this._lastShadowZ = 9999;
    this._lastShadowAt = 0;
    this.pianoStep = 0;
    this.photoMode = false;
    this.activeBenchView = null;
    this.activePostcard = null;
    this.timeOfDay = 'day'; // 'day' | 'sunset' | 'night'
    this._todFactor = 0;
    this._todTarget = 0;
    this._trainHornCooldown = 0;
    this.carouselRide = false;
    this.carouselSpeed = 1.0;

    // Armory & store interactions state
    this.equippedWeaponId = null;
    this.ammo = 0;
    this.maxAmmo = 0;
    this.fireCooldown = 0;
    this.recoilAmt = 0;
    this.reloadTimer = 0;
    this.aiming = false;
    this._aimBlend = 0;
    this._weaponViewMesh = null;
    this._fpsArms = null;
    this.activeBook = null;
    this.wishAltarOpen = false;
    this.bookIdx = 0;
    this.cupcakesCollected = 0;
    this.balloonsPopped = 0;
    this.shotsFired = 0;
    this.lastPrizeWeaponId = 'machine_gun';
    this.firingHeld = false;
    this._keyFireHeld = false;
    this._ptrFireHeld = false;
    this._ptrDownAt = 0;
    this._dragDist = 0;
    this._aimOrigin = new THREE.Vector3();
    this._aimDir = new THREE.Vector3();

    // Active overlays
    this.activeClue = null;
    this.activeDialogue = null;
    this.nearby = null;
    this.toast = null;
    this._toastTimer = 0;
    this.muted = false;

    // Finale choreography state
    this._finaleTimer = 0;
    this._finalePhase = 'none'; // 'talk' | 'hug' | 'reveal' | 'candles' | 'slice' | 'done'
    this.candlesLit = true;
    this.cakeSliced = false;

    // Input & camera state
    this.keys = { w: false, s: false, a: false, d: false, shift: false, space: false };
    this.joy = { x: 0, y: 0 };
    this.driveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.activeVehicle = null;
    this.vehicleCamMode = 'chase'; // 'chase' | 'cockpit'
    this._camFollowOffsetYaw = 0;
    this.player = { x: 0, y: 0, z: 33.5, yaw: Math.PI, speed: 0 };
    this.camYaw = 0.0;
    this.camPitch = 0.24;
    this.camDist = 4.6;
    this.vehLookYaw = 0.0;
    this.vehLookPitch = 0.0;
    this.seatLookYaw = 0.0;
    this.seatLookPitch = 0.0;
    this._lastDragAt = 0;
    this._dragging = false;
    this._lastPtrX = 0;
    this._lastPtrY = 0;
    this._stepTimer = 0;
    this._prevCamPos = new THREE.Vector3();
    this._curCamLook = new THREE.Vector3();

    // Audio
    this.audio = new MysteryAudio();
    this.audio.setVolumes({
      master: this.settings.masterVol,
      music: this.settings.musicVol,
      ambience: this.settings.ambienceVol,
      sfx: this.settings.sfxVol,
    });

    // Space Express & Asgard Realm Journey State
    this.worldMode = 'village'; // 'village' | 'rail_depart' | 'space_ascent' | 'space_cruise' | 'planet_landing' | 'planet_roam'
    this.rideProgress = 0;
    this.rideCam = 'chase'; // 'chase' | 'dome' | 'front'
    this.asgardPreset = 'overview'; // 'overview' | 'palace' | 'bifrost' | 'city' | 'waterfalls' | 'underside'
    this.asgardQuality = this.isSoftwareGl ? 'medium' : 'high';
    this.asgardIntroActive = false;
    this.asgardIntroProgress = 0;
    this.asgardIntroShotLabel = '';
    this.asgardDist = 1760;
    this.asgardTarget = new THREE.Vector3(24, 18, 22);
    this._asgardTargetGoal = new THREE.Vector3(24, 18, 22);
    this._asgardYawGoal = 0.62;
    this._asgardPitchGoal = 0.25;
    this._asgardDistGoal = 1760;
    this._asgardTransition = false;
    this._savedVillageFog = null;
    this.reunionMet = false;
    this.reunionCardOpen = false;
    // Inter-City Commuter Tram Ride State
    this.tramRide = { active: false, camMode: 'chase' };
    this._tramLoopPoints = [];
    this.asiaStats = {
      totalCatalog: 349,
      loadedWorld: 0,
      plannedWorld: 0,
      activeLoads: 0,
      queued: 0,
      customCount: 0,
      preferLod2: true,
      failedCount: 0,
      customSpawns: [],
    };
    this._rideTimer = 0;

    this._initRenderer();
    this._initScene();
    this._bindEvents();
    this._syncLightingForZone(this.zoneId, true);
    this._emit(true);
    this._tick();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    const targetPR = this.isSoftwareGl ? 1 : this.settings.quality === 'balanced' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(targetPR);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8cc2eb);
    this.scene.fog = null;

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.06, 820);
    this.camera.position.set(10, 4.2, 42);
    this.scene.add(this.camera);

    // Studio environment reflection via RoomEnvironment on all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Crisp bright daylight boutique-hotel rig (single shadow-casting sun key)
    this.hemi = new THREE.HemisphereLight(0xb8dcfa, 0x9c8f7d, 1.22);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff4de, 1.88);
    this.sun.position.set(18, 30, 22);
    this.sun.castShadow = !this.isSoftwareGl;
    const isCompactViewport = window.innerWidth < 900 || ('ontouchstart' in window);
    const sm = this.settings.quality === 'balanced' || isCompactViewport ? 1024 : 2048;
    this.sun.shadow.mapSize.set(sm, sm);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 95;
    this.sun.shadow.camera.left = -28;
    this.sun.shadow.camera.right = 28;
    this.sun.shadow.camera.top = 28;
    this.sun.shadow.camera.bottom = -28;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // PBR material library & Venue architecture
    this.pbr = new PBRMaterialLibrary(this.renderer);
    this.venue = new VenueBuilder(this.pbr, this.renderer, this.isSoftwareGl);
    this.scene.add(this.venue.build());
    this.venue.setQualityPreset(this.settings.quality);

    // Zero-bloat jsDelivr CDN streaming manager for all 349 asia-3d-assets models
    this.asiaAssets = new AsiaAssetsManager(this.venue, {
      onStatus: (stats) => {
        this.asiaStats = stats;
        this._emit(false);
      },
    });
    this.asiaAssets.setMaxAnisotropy(this.renderer.capabilities.getMaxAnisotropy?.() || 4);

    // Victorian Brass-and-Glass Grand Railway Station, Curved Milky Way Space Express, Vishwaroopam Vishnu & Emerald Sanctuary Planet
    this.railwaySpace = new RailwaySpaceBuilder(this.venue, this.scene, this.isSoftwareGl);
    this._cosmicAudio = null;
    this._vishnuShankhFired = false;
    this._vishnuFluteFired = false;
    this._vishnuChimeFired = false;

    // City 3: Little Tokyo (all 57 Polyfork GLB models on native 4m grid + drifting sakura)
    this.littleTokyo = new LittleTokyoBuilder(this.venue, this.scene);
    this.littleTokyo.setMaxAnisotropy(this.renderer.capabilities.getMaxAnisotropy?.() || 4);

    // Inter-City Overpass Bridges, Connector Highway & 3-Car Express Train Loop
    this.interCityTransit = new InterCityTransitBuilder(this.venue, this.scene);
    this.venue.interCityTransit = this.interCityTransit;
    this._tramLoopPoints = this.interCityTransit.getMapTramLoopPoints();

    // Grand Cityscape Landmarks, Dense Street Blocks, Billboards, Fountains, Cafes & Wildlife
    this.grandCities = new GrandCityArchitect(this.venue, this.scene);

    // Colossal Central Yggdrasil Sakura World Tree (visible from all 3 cities + global drifting petals + Wish Altar)
    this.worldTree = new YggdrasilWorldTree(this.scene, this.isSoftwareGl);

    // Smart Signal-Controlled Road Traffic, LED Countdown Crosswalks, Rail Boom Gates & Pedestrians
    this.cityTraffic = new CityTrafficBuilder(this.venue, this.scene, {
      onCrosswalkWalkChirp: (ix, iz) => {
        if (Math.hypot(this.player.x - ix, this.player.z - iz) < 28) {
          this.audio.playCrosswalkChirp?.();
        }
      },
    });

    // City 2: Redesigned Gridded Jaiuu's World Heritage City (all asia-3d-assets models auto-streamed on boot)
    this.asiaAssets.startVillageIntegration();

    // Characters scaled to realistic human heights (Jeetu ~1.67 m, Jaiuu ~1.72 m)
    this.jeetuRig = createJeetuRig();
    this.jeetuRig.root.scale.setScalar(0.61);
    this.scene.add(this.jeetuRig.root);

    this.jaiuuRig = createJaiuuRig();
    this.jaiuuRig.root.scale.setScalar(0.62);
    this.jaiuuRig.root.position.set(0, 9.8, -3.5);
    this.jaiuuRig.root.rotation.y = 0;
    this.scene.add(this.jaiuuRig.root);

    // Jeetu the Cow (~1.45 m shoulder height) with custom "JEETU" brass/cream collar name tag!
    this.cowRig = createCowRig(this.venue.legacyTex);
    this.cowRig.root.scale.setScalar(0.78);
    this.cowRig.root.position.set(-11.5, 0, -29.5);
    this.cowRig.root.rotation.y = 0.45;
    const tagMat = this.pbr.signTexture('JEETU', { bg: '#f6ebd2', fg: '#2b1b12', border: '#c89a45', width: 256, height: 128 });
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.05), tagMat);
    tag.position.set(0, 1.02, 1.08);
    this.cowRig.root.add(tag);
    this.scene.add(this.cowRig.root);

    // Role NPCs (Meera, Chef Rohan, Vikram)
    this.npcs = new Map();
    let npcIdx = 0;
    for (const [id, data] of Object.entries(NPC_DIALOGUES)) {
      if (data.isCow) continue;
      const rig = createNPCRig(data);
      rig.root.scale.setScalar(data.isFemale ? 0.605 : 0.625 + (npcIdx % 2) * 0.015);
      rig.root.position.set(data.x, data.y || 0, data.z);
      rig.root.rotation.y = data.yaw || 0;
      this.scene.add(rig.root);
      this.npcs.set(id, { rig, data });
      npcIdx += 1;
    }

    // 4 Hidden Rooftop Friends (tucked behind corner planters until reveal!)
    this.friends = FRIENDS_CAST.map((f, fIdx) => {
      const rig = createNPCRig({ ...f, hatStyle: 'hair', apronColor: '#d9c8ad' });
      rig.root.scale.setScalar(0.60 + (fIdx % 3) * 0.015);
      rig.root.position.set(f.startX, 9.8, f.startZ);
      rig.root.rotation.y = Math.atan2(-f.startX, -2 - f.startZ);
      this.scene.add(rig.root);
      return { ...f, rig, curX: f.startX, curZ: f.startZ };
    });

    // First frame compiles only visible shaders immediately instead of blocking startup across all 4 sectors.
    this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
    this._gpLoopPoints = this.venue.grandPrix ? this.venue.grandPrix.getMapLoopPoints() : [];
    this._syncFavorProps();
    this._syncRacingProps();
    if (this.flags.hasSilverKey) this.venue.setDoorOpen('door_prep', true, -1.4);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    this._onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        if (e.code === 'Escape' && this.wishAltarOpen) this.closeWishAltar();
        return;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.w = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keys.s = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.a = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.d = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.shift = true;
      if (e.code === 'Space') {
        if (this.activeVehicle) e.preventDefault();
        this.keys.space = true;
      }
      if (e.code === 'KeyH' && this.activeVehicle) {
        this.honkVehicle();
      }
      if (e.code === 'KeyC' && this.activeVehicle) {
        this.toggleVehicleCamera();
      }
      if (e.code === 'KeyR' && this.activeVehicle) {
        this.resetVehicleOnTrack();
      } else if (e.code === 'KeyR' && this.equippedWeaponId && !this.activeVehicle && this.state === M_STATES.PLAYING) {
        this.reloadWeapon();
      }
      if (e.code === 'KeyF' && this.equippedWeaponId && !this.activeVehicle && this.state === M_STATES.PLAYING) {
        if (!e.repeat) this.fireWeapon();
        this._keyFireHeld = true;
      }
      if (e.code === 'KeyZ' && this.equippedWeaponId && !this.activeVehicle && this.state === M_STATES.PLAYING) {
        this.toggleAim();
      }
      if (e.code === 'KeyE' || e.code === 'Enter') {
        if (this.state === M_STATES.PLAYING) {
          if (this.activeBook) {
            this.closeBook();
          } else if (this.activeVehicle) this.exitVehicle();
          else this.triggerInteract();
        }
        else if (this.state === M_STATES.DIALOGUE) this.advanceDialogue();
        else if (this.state === M_STATES.INSPECT) this.closeInspect();
      }
      if (e.code === 'KeyN' || e.code === 'Tab') {
        e.preventDefault();
        if (this.state === M_STATES.PLAYING) this.setState(M_STATES.NOTEBOOK);
        else if (this.state === M_STATES.NOTEBOOK) this.setState(M_STATES.PLAYING);
      }
      if (e.code === 'Escape') {
        if (this.wishAltarOpen) {
          this.closeWishAltar();
          return;
        }
        if (this.activeBook) {
          this.closeBook();
          return;
        }
        if (this.photoMode) {
          this.setPhotoMode(false);
          return;
        }
        if (this.activeVehicle) {
          this.exitVehicle();
          return;
        }
        if (this.activeBenchView || this.carouselRide || this.activePostcard) {
          this.activeBenchView = null;
          this.carouselRide = false;
          this.activePostcard = null;
          this.seatLookYaw = 0;
          this.seatLookPitch = 0;
          this._emit(true);
          return;
        }
        const closable = [
          M_STATES.NOTEBOOK,
          M_STATES.SETTINGS,
          M_STATES.ROOMS,
          M_STATES.INSPECT,
          M_STATES.PUZZLE_RECEIPT,
          M_STATES.PUZZLE_KEYPAD,
          M_STATES.PUZZLE_CCTV,
          M_STATES.PHOTO_BOOTH,
        ];
        if (closable.includes(this.state)) {
          this.setState(M_STATES.PLAYING);
          this.activeClue = null;
          this._emit(true);
        }
      }
    };
    this._onKeyUp = (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.w = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keys.s = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.a = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.d = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.shift = false;
      if (e.code === 'Space') this.keys.space = false;
      if (e.code === 'KeyF') this._keyFireHeld = false;
    };
    this._onPtrDown = (e) => {
      if (e.button === 2 && this.equippedWeaponId && !this.activeVehicle && this.state === M_STATES.PLAYING) {
        this.setAim(true);
        return;
      }
      this._dragging = true;
      this._dragDist = 0;
      this._lastPtrX = e.clientX;
      this._lastPtrY = e.clientY;
      this._ptrDownAt = performance.now();
      if (e.button === 0 && this.equippedWeaponId === 'machine_gun' && !this.activeVehicle && !this.activeBook && this.state === M_STATES.PLAYING) {
        this._ptrFireHeld = true;
      }
    };
    this._onPtrMove = (e) => {
      if (!this._dragging || this.state !== M_STATES.PLAYING) return;
      const dx = e.clientX - this._lastPtrX;
      const dy = e.clientY - this._lastPtrY;
      this._dragDist += Math.hypot(dx, dy);
      this._lastPtrX = e.clientX;
      this._lastPtrY = e.clientY;
      this._lastDragAt = performance.now();
      const inFps = Boolean(this.equippedWeaponId && !this.activeVehicle && !this.photoMode && !this.activeBenchView && !this.carouselRide);
      const aimSlow = inFps && this.aiming ? (this.equippedWeaponId === 'bolt_rifle' ? 0.42 : 0.65) : 1.0;
      const s = 0.0054 * this.settings.mouseSens * aimSlow;
      if (this.activeVehicle && !this.photoMode && !this.activePostcard) {
        this.vehLookYaw -= dx * s;
        this.vehLookPitch = THREE.MathUtils.clamp(this.vehLookPitch + dy * s, -1.48, 1.48);
        return;
      }
      if ((this.activeBenchView || this.carouselRide) && !this.photoMode && !this.activePostcard) {
        this.seatLookYaw -= dx * s;
        this.seatLookPitch = THREE.MathUtils.clamp(this.seatLookPitch + dy * s, -1.48, 1.48);
        return;
      }
      if (this.worldMode === 'planet_roam') {
        this._asgardTransition = false;
        this.camYaw -= dx * 0.0052;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0048, -1.05, 1.24);
        return;
      }
      this.camYaw -= dx * s;
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + dy * s,
        -1.50,
        1.50
      );
    };
    this._onPtrUp = (e) => {
      if (e?.button === 2 && this.aiming) {
        this.setAim(false);
        return;
      }
      this._ptrFireHeld = false;
      const wasClick = this._dragging && this._dragDist < 6;
      this._dragging = false;
      if (wasClick && this.equippedWeaponId && !this.activeVehicle && !this.activeBook && this.state === M_STATES.PLAYING) {
        this.fireWeapon();
      }
    };
    this._onContextMenu = (e) => {
      if (this.equippedWeaponId && !this.activeVehicle && this.state === M_STATES.PLAYING) {
        e.preventDefault();
      }
    };
    this._onWheel = (e) => {
      if (this.state !== M_STATES.PLAYING) return;
      if (this.worldMode === 'planet_roam') {
        if (this.asgardIntroActive) this.skipAsgardCinematic();
        this._asgardTransition = false;
        this.asgardDist = THREE.MathUtils.clamp(this.asgardDist + e.deltaY * 1.15, 220, 3600);
        this._asgardDistGoal = this.asgardDist;
        return;
      }
      if (this.equippedWeaponId && !this.activeVehicle) return;
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 2.4, 7.8);
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointerdown', this._onPtrDown);
    window.addEventListener('pointermove', this._onPtrMove);
    window.addEventListener('pointerup', this._onPtrUp);
    this.canvas.addEventListener('contextmenu', this._onContextMenu);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: true });
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.settings) this.settings = { ...this.settings, ...data.settings };
      if (data.hasProgress) {
        this.hasSave = true;
        this._savedState = data;
      }
    } catch {
      // ignore storage errors
    }
  }

  _persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        hasProgress: this.state !== M_STATES.TITLE,
        chapterId: this.chapterId,
        zoneId: this.zoneId,
        player: { x: this.player.x, y: this.player.y, z: this.player.z, yaw: this.player.yaw },
        inspectedClues: [...this.inspectedClues],
        talkedNpcs: [...this.talkedNpcs],
        flags: this.flags,
        timelineEntries: this.timelineEntries,
        envelopeOpened: this.envelopeOpened,
        puzzles: this.puzzles,
        favors: this.favors,
        deductionLinks: this.deductionLinks,
        photoFrames: this.photoFrames,
        collectedStamps: this.collectedStamps,
        wardrobe: this.wardrobe,
        trackStars: [...this.trackStars],
        bestLapMs: this.bestLapMs,
        trackQuestComplete: this.trackQuestComplete,
        trackLiveryOn: this.trackLiveryOn,
        balloonsPopped: this.balloonsPopped,
        shotsFired: this.shotsFired,
        lastPrizeWeaponId: this.lastPrizeWeaponId,
        settings: this.settings,
      }));
      this.hasSave = true;
    } catch {
      // ignore
    }
  }

  startNewGame() {
    this.audio.unlock();
    this.audio.playClick();
    this.chapterId = 'prologue';
    this.zoneId = 'street';
    this.inspectedClues = new Set();
    this.talkedNpcs = new Set();
    this.flags = {
      hasNotebook: false,
      kitchenContradictionSolved: false,
      cowMet: false,
      hasSilverKey: false,
      prepSolved: false,
      finaleComplete: false,
    };
    this.timelineEntries = [];
    this.envelopeOpened = true;
    this.puzzles = {
      receiptAssembled: false,
      chillerUnlocked: false,
      cctvScrubbed: false,
    };
    this.favors = {
      bellRings: 0,
      hasEspresso: false,
      espressoDelivered: false,
      hasApple: false,
      appleGiven: false,
    };
    this.deductionLinks = [];
    this.photoFrames = [];
    this.collectedStamps = [];
    this.wardrobe = { paletteId: 'berry', hat: 'bow', holdingGelato: false };
    this.trackStars = new Set();
    this.bestLapMs = null;
    this.trackQuestComplete = false;
    this.trackLiveryOn = false;
    this.lapRunning = false;
    this.currentLapMs = 0;
    this.nextCheckpoint = 0;
    this.boostTimer = 0;
    if (this.venue) this.venue.gpConfetti = false;
    this._syncRacingProps();
    this.activeBenchView = null;
    this.carouselRide = false;
    this.holsterWeapon(true);
    this.activeBook = null;
    this.cupcakesCollected = 0;
    this.balloonsPopped = 0;
    this.shotsFired = 0;
    this.lastPrizeWeaponId = 'machine_gun';
    if (this.venue?.armory) this.venue.armory.poppedTotal = 0;
    this.photoMode = false;
    this.candlesLit = true;
    this.cakeSliced = false;
    this._finalePhase = 'none';
    this._resetFriends();
    this.venue.setDoorOpen('door_prep', false);
    this.venue.setDoorOpen('door_kitchen', false);
    this.venue.setDoorOpen('door_corridor', false);
    this.venue.setDoorOpen('door_garden', false);
    this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, false);
    this._syncFavorProps();
    const sp = ZONES.street.spawn;
    this.player = { ...sp, speed: 0 };
    this.camYaw = 0;
    this.camPitch = 0.22;
    this.camDist = 4.6;
    this.jeetuRig.root.scale.setScalar(0.61);
    this.state = M_STATES.PLAYING;
    this.audio.setZone('street');
    this._syncLightingForZone('street', true);
    this._showToast('Sunny morning at The Marigold Hotel. Step inside to find Jaiuu.');
    this._persistSave();
    this._emit(true);
  }

  continueGame() {
    this.audio.unlock();
    this.audio.playClick();
    const d = this._savedState;
    if (!d) { this.startNewGame(); return; }
    this.chapterId = d.chapterId || 'prologue';
    this.zoneId = d.zoneId || 'street';
    this.inspectedClues = new Set(d.inspectedClues || []);
    this.talkedNpcs = new Set(d.talkedNpcs || []);
    this.flags = { ...this.flags, ...(d.flags || {}) };
    this.timelineEntries = d.timelineEntries || [];
    this.envelopeOpened = true;
    this.puzzles = { ...this.puzzles, ...(d.puzzles || {}) };
    this.favors = { ...this.favors, ...(d.favors || {}) };
    this.deductionLinks = Array.isArray(d.deductionLinks) ? [...d.deductionLinks] : [];
    this.photoFrames = Array.isArray(d.photoFrames) ? [...d.photoFrames] : [];
    this.collectedStamps = Array.isArray(d.collectedStamps) ? [...d.collectedStamps] : [];
    this.wardrobe = d.wardrobe ? { ...this.wardrobe, ...d.wardrobe } : this.wardrobe;
    this.trackStars = new Set(Array.isArray(d.trackStars) ? d.trackStars : []);
    this.bestLapMs = typeof d.bestLapMs === 'number' ? d.bestLapMs : null;
    this.trackQuestComplete = Boolean(d.trackQuestComplete);
    this.trackLiveryOn = Boolean(d.trackLiveryOn);
    this.balloonsPopped = Number.isFinite(d.balloonsPopped) ? d.balloonsPopped : 0;
    this.shotsFired = Number.isFinite(d.shotsFired) ? d.shotsFired : this.balloonsPopped;
    this.lastPrizeWeaponId = typeof d.lastPrizeWeaponId === 'string' && ARMORY_WEAPONS[d.lastPrizeWeaponId] ? d.lastPrizeWeaponId : 'machine_gun';
    if (this.venue?.armory) this.venue.armory.poppedTotal = this.balloonsPopped;
    this.lapRunning = false;
    this.currentLapMs = 0;
    this.nextCheckpoint = 0;
    this.boostTimer = 0;
    if (this.venue) this.venue.gpConfetti = this.trackQuestComplete;
    this.activeBenchView = null;
    this.carouselRide = false;
    this.photoMode = false;
    this.activeVehicle = null;
    this.audio.stopEngine();
    if (d.player) this.player = { ...d.player, speed: 0 };
    this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
    this._syncFavorProps();
    this._syncRacingProps();
    if (this.flags.hasSilverKey) this.venue.setDoorOpen('door_prep', true, -1.4);
    this.state = M_STATES.PLAYING;
    this.audio.setZone(this.zoneId);
    this._syncLightingForZone(this.zoneId, true);
    if (this.chapterId === 'explore') this.audio.startRooftopMusic();
    this._emit(true);
  }

  breakWaxSeal() {
    this.audio.unlock();
    this.audio.playWaxBreak();
    this.envelopeOpened = true;
    this._emit(true);
  }

  _syncFavorProps() {
    const a = this.venue?.animated;
    if (!a) return;
    if (a.espressoTinMesh) {
      a.espressoTinMesh.visible = !this.favors.hasEspresso && !this.favors.espressoDelivered;
    }
    this.venue?.life?.syncCollectedStamps?.(this.collectedStamps);
    this._applyWardrobe();
    if (a.pickupAppleMesh) {
      a.pickupAppleMesh.visible = !this.favors.hasApple && !this.favors.appleGiven;
    }
    if (a.pickupAppleStem) {
      a.pickupAppleStem.visible = !this.favors.hasApple && !this.favors.appleGiven;
    }
  }

  resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    this.hasSave = false;
    this._savedState = null;
    this.startNewGame();
  }

  _resetFriends() {
    this.friends.forEach((f) => {
      f.curX = f.startX; f.curZ = f.startZ;
      f.rig.root.position.set(f.startX, 9.8, f.startZ);
      f.rig.root.rotation.y = Math.atan2(-f.startX, -2 - f.startZ);
    });
  }

  setState(next) {
    this.audio.unlock();
    this.audio.playClick();
    this.state = next;
    this.keys = { w: false, s: false, a: false, d: false, shift: false };
    this.joy = { x: 0, y: 0 };
    this._emit(true);
  }

  toggleMute() {
    this.muted = !this.muted;
    this.audio.setMuted(this.muted);
    this._cosmicAudio?.setMuted(this.muted);
    this._emit(true);
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    this.audio.setVolumes({
      master: this.settings.masterVol,
      music: this.settings.musicVol,
      ambience: this.settings.ambienceVol,
      sfx: this.settings.sfxVol,
    });
    const isBalanced = this.settings.quality === 'balanced';
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : isBalanced ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.sun.shadow.mapSize.set(isBalanced ? 1024 : 2048, isBalanced ? 1024 : 2048);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.venue.setQualityPreset(this.settings.quality);
    this._persistSave();
    this._emit(true);
  }

  setJoystick(x, y) {
    this.joy.x = x;
    this.joy.y = y;
  }

  jumpToRoom(zoneId) {
    if (zoneId === 'planet') {
      this.audio.unlock();
      this.audio.playClick();
      this._enterPlanetRoam();
      return;
    }
    const z = ZONES[zoneId];
    if (!z) return;
    if (this.worldMode !== 'village') {
      this._restoreEarthVillage();
    }
    this.tramRide.active = false;
    this.audio.unlock();
    this.audio.playClick();
    this.player.x = z.spawn.x;
    this.player.y = z.spawn.y;
    this.player.z = z.spawn.z;
    this.player.yaw = z.spawn.yaw;
    this.zoneId = zoneId;
    this.audio.setZone(zoneId);
    this._syncLightingForZone(zoneId, false);
    this.state = M_STATES.PLAYING;
    if (zoneId === 'station') {
      this.audio.playStationBell();
    }
    if (zoneId === 'rooftop' && this.flags.finaleComplete) this.audio.startRooftopMusic();
    this._showToast(`Moved to ${z.name}`);
    this._emit(true);
  }

  _setWorldLayerVisibility(layer) {
    const isVillage = layer === 'village';
    const isPlanet = layer === 'planet';
    const isSpace = layer === 'space';
    this.venue.root.visible = isVillage;
    this.jaiuuRig.root.visible = isVillage;
    this.cowRig.root.visible = isVillage;
    this.npcs.forEach((n) => {
      if (n?.rig?.root) n.rig.root.visible = isVillage;
    });
    this.friends.forEach((f) => {
      if (f?.rig?.root) f.rig.root.visible = isVillage;
    });
    this.worldTree?.setVisible(isVillage);
    // Keep Earth's daylight sun/hemi off during Asgard exterior so Asgard's cosmic lighting rig shines purely
    if (this.sun) this.sun.visible = !isPlanet;
    if (this.hemi) this.hemi.visible = !isPlanet;
    // Apply subtle distance fog for kilometer-scale cosmic atmospheric separation inside Asgard
    if (isPlanet) {
      if (!this._savedVillageFog && this.scene.fog && !(this.scene.fog.isFogExp2 && this.scene.fog.color.getHex() === 0x07081a)) {
        this._savedVillageFog = this.scene.fog;
      }
      this.scene.fog = new THREE.FogExp2(0x07081a, 0.00016);
    } else if (this._savedVillageFog) {
      this.scene.fog = this._savedVillageFog;
      this._savedVillageFog = null;
    } else if (isSpace) {
      this.scene.fog = null;
    }
    // Keep camera near/far planes tuned per realm so multi-kilometer Asgard & 6200m nebula stay razor-sharp
    const wantNear = isPlanet ? 1.5 : isSpace ? 0.5 : 0.06;
    const wantFar = isPlanet ? 15000 : isSpace ? 4200 : 820;
    if (this.camera && (this.camera.far !== wantFar || this.camera.near !== wantNear)) {
      this.camera.near = wantNear;
      this.camera.far = wantFar;
      this.camera.updateProjectionMatrix();
    }
  }

  _startCosmicAudio() {
    try {
      if (!this._cosmicAudio) {
        this._cosmicAudio = new HanumanAudio();
      }
      this._cosmicAudio.setMuted(Boolean(this.muted));
      this._cosmicAudio.unlock();
      this._vishnuShankhFired = false;
      this._vishnuFluteFired = false;
      this._vishnuChimeFired = false;
    } catch {}
  }

  _stopCosmicAudio() {
    try {
      this._cosmicAudio?.fadeOut?.(0.75);
    } catch {}
    this._vishnuShankhFired = false;
    this._vishnuFluteFired = false;
    this._vishnuChimeFired = false;
  }

  _restoreEarthVillage() {
    this.worldMode = 'village';
    this.reunionCardOpen = false;
    this._stopCosmicAudio();
    this._setWorldLayerVisibility('village');
    this.railwaySpace.parkTrainAtStation();
    this.jeetuRig.root.visible = true;
    this.scene.background = new THREE.Color(0x8cc2eb);
    this.sun.intensity = 1.88;
  }

  _enterPlanetRoam() {
    this.worldMode = 'planet_roam';
    this.rideProgress = 1;
    this._stopCosmicAudio();
    this._setWorldLayerVisibility('planet');
    this.jeetuRig.root.visible = false;
    this.railwaySpace.parkTrainOnPlanet();
    const preset = ASGARD_CAMERA_PRESETS.overview;
    this.asgardPreset = 'overview';
    this.camYaw = preset.yaw;
    this.camPitch = preset.pitch;
    this.asgardDist = preset.dist;
    this.asgardTarget.copy(preset.target);
    this._asgardYawGoal = preset.yaw;
    this._asgardPitchGoal = preset.pitch;
    this._asgardDistGoal = preset.dist;
    this._asgardTargetGoal.copy(preset.target);
    this._asgardTransition = false;
    this.zoneId = 'planet';
    this.scene.background = new THREE.Color(0x050411);
    this.state = M_STATES.PLAYING;
    this.railwaySpace.asgardRealm?.setQuality?.(this.asgardQuality);
    this.startAsgardCinematic();
    this._showToast('Arrived at Asgard · Watch the arrival tour or drag anytime to explore.');
    this._emit(true);
  }

  setAsgardPreset(presetId = 'overview') {
    if (this.asgardIntroActive) {
      this.asgardIntroActive = false;
      this.asgardIntroShotLabel = '';
    }
    const preset = ASGARD_CAMERA_PRESETS[presetId] || ASGARD_CAMERA_PRESETS.overview;
    this.asgardPreset = preset.id;
    this._asgardYawGoal = preset.yaw;
    this._asgardPitchGoal = preset.pitch;
    this._asgardDistGoal = preset.dist;
    this._asgardTargetGoal.copy(preset.target);
    this._asgardTransition = true;
    this.audio.playClick();
    this._emit(true);
  }

  setAsgardQuality(level = 'high') {
    const q = level === 'low' || level === 'medium' ? level : 'high';
    this.asgardQuality = q;
    this.railwaySpace?.asgardRealm?.setQuality?.(q);
    this.audio.playClick();
    this._showToast(`Asgard graphics quality: ${q.toUpperCase()}`);
    this._emit(true);
  }

  startAsgardCinematic() {
    this.asgardIntroActive = true;
    this.asgardIntroProgress = 0;
    this.asgardIntroShotLabel = 'The Cosmos';
    this._asgardTransition = false;
    this._emit(true);
  }

  skipAsgardCinematic() {
    if (!this.asgardIntroActive) return;
    this.asgardIntroActive = false;
    this.asgardIntroProgress = 1;
    this.asgardIntroShotLabel = '';
    const preset = ASGARD_CAMERA_PRESETS.overview;
    this.asgardPreset = 'overview';
    this.camYaw = preset.yaw;
    this.camPitch = preset.pitch;
    this.asgardDist = preset.dist;
    this.asgardTarget.copy(preset.target);
    this._asgardYawGoal = preset.yaw;
    this._asgardPitchGoal = preset.pitch;
    this._asgardDistGoal = preset.dist;
    this._asgardTargetGoal.copy(preset.target);
    this._emit(true);
  }

  boardTrain() {
    this.audio.unlock();
    if (this.activeVehicle) this.exitVehicle();
    if (this.equippedWeaponId) this.holsterWeapon();
    this.audio.playTrainWhistle();
    this.audio.playStationBell();
    this.worldMode = 'rail_depart';
    this.rideProgress = 0;
    this._rideTimer = 0;
    this.rideCam = 'chase';
    this.reunionCardOpen = false;
    this._setWorldLayerVisibility('village');
    this.jeetuRig.root.visible = false;
    this.railwaySpace.parkTrainAtStation();
    this._showToast('All aboard! Royal Space Express departing for the Milky Way & Asgard…');
    this._emit(true);
  }

  skipTrainRide() {
    if (this.worldMode === 'village' || this.worldMode === 'planet_roam') return;
    this._stopCosmicAudio();
    this.audio.playReunionChime();
    this._enterPlanetRoam();
  }

  cycleRideCamera() {
    const order = ['chase', 'dome', 'front'];
    const idx = order.indexOf(this.rideCam);
    this.rideCam = order[(idx + 1) % order.length];
    this.audio.playClick();
    this._emit(true);
  }

  boardTram() {
    if (!this.interCityTransit || this.worldMode !== 'village') return;
    if (this.activeVehicle) this.exitVehicle();
    if (this.equippedWeaponId) this.holsterWeapon();
    this.tramRide.active = true;
    this.tramRide.camMode = 'chase';
    this.audio.playStationBell?.();
    this._showToast(`Boarded Inter-City Tram — Next stop: ${this.interCityTransit.getNextStop().name}`);
    this._emit(true);
  }

  exitTram() {
    if (!this.tramRide.active) return;
    const stop = this.interCityTransit?.getCurrentStop() || TRAM_STOPS[0];
    this.tramRide.active = false;
    this.player.x = stop.exit.x;
    this.player.y = stop.exit.y || 0;
    this.player.z = stop.exit.z;
    this.player.yaw = stop.yaw;
    this.player.speed = 0;
    this.camYaw = stop.yaw + Math.PI;
    this.audio.playReunionChime?.();
    this._showToast(`Arrived at ${stop.name} (${stop.city})`);
    this._emit(true);
  }

  skipTramStop() {
    if (!this.interCityTransit) return;
    const stop = this.interCityTransit.skipToNextStop();
    this.audio.playStationBell?.();
    if (this.tramRide.active) {
      this._showToast(`Express jump to ${stop.name} (${stop.city})`);
    }
    this._emit(true);
  }

  cycleTramCamera() {
    const order = ['chase', 'window', 'front'];
    const idx = order.indexOf(this.tramRide.camMode);
    this.tramRide.camMode = order[(idx + 1) % order.length];
    this.audio.playClick();
    this._emit(true);
  }

  setTimeOfDay(mode) {
    if (!['day', 'sunset', 'night'].includes(mode)) return;
    this.timeOfDay = mode;
    this._todTarget = mode === 'night' ? 1.0 : mode === 'sunset' ? 0.55 : 0.0;
    this.grandCities?.setTimeOfDayFactor(this._todTarget);
    this.cityTraffic?.setTimeOfDayFactor(this._todTarget);
    this.worldTree?.setTimeOfDayFactor(this._todTarget);
    this.audio.playClick();
    this._emit(true);
  }

  setPostcardView(id) {
    if (!id) {
      this.activePostcard = null;
      this.audio.playClick();
      this._emit(true);
      return;
    }
    const vp = POSTCARD_VIEWPOINTS.find((p) => p.id === id);
    if (!vp) return;
    this.activeBenchView = null;
    this.carouselRide = false;
    this.activePostcard = vp;
    this.audio.playClick();
    this._showToast(`Postcard View · ${vp.label} — ${vp.subtitle}`);
    this._emit(true);
  }

  returnFromPlanet() {
    this.audio.unlock();
    this.audio.playStationBell();
    this._restoreEarthVillage();
    this.player.x = PLATFORM_BOARD_POS.x;
    this.player.y = PLATFORM_BOARD_POS.y;
    this.player.z = PLATFORM_BOARD_POS.z;
    this.player.yaw = -Math.PI / 2;
    this.zoneId = 'station';
    this._showToast('Returned safely to Marigold Grand Station!');
    this._emit(true);
  }

  closeReunionCard() {
    this.reunionCardOpen = false;
    this._emit(true);
  }

  async spawnAsiaAsset(id) {
    if (!this.asiaAssets) return;
    this.audio.unlock();
    try {
      const dist = 3.8;
      const sx = this.player.x + Math.sin(this.player.yaw) * dist;
      const sz = this.player.z + Math.cos(this.player.yaw) * dist;
      this._showToast('Streaming 3D model from CDN…');
      const meta = await this.asiaAssets.spawnModelNearPlayer(id, sx, sz, this.player.yaw + Math.PI);
      this.audio.playClueFound();
      this._showToast(`Placed ${meta.title} (${meta.lod2File ? 'LOD2' : 'GLB'})!`);
      this._emit(true);
    } catch {
      this._showToast('Could not stream that model right now. Try another or retry.');
    }
  }

  undoAsiaSpawn() {
    const rem = this.asiaAssets?.removeLastSpawn();
    if (rem) {
      this._showToast(`Removed ${rem.title}`);
      this._emit(true);
    }
  }

  clearAsiaSpawns() {
    this.asiaAssets?.clearSpawns();
    this._showToast('Cleared all custom spawned models.');
    this._emit(true);
  }

  setAsiaPreferLod2(flag) {
    this.asiaAssets?.setPreferLod2(flag);
    this._emit(true);
  }

  solveKitchenContradiction() {
    if (this.flags.kitchenContradictionSolved) return;
    const hasTwo = ['frosting_smear', 'broken_seal', 'fridge_alarm_log'].filter((id) => this.inspectedClues.has(id)).length >= 2;
    if (!hasTwo || !this.talkedNpcs.has('chef_rohan')) {
      this._showToast('Talk to Chef Rohan and inspect at least two kitchen clues first.');
      return;
    }
    this.flags.kitchenContradictionSolved = true;
    this.audio.playClueFound();
    this.chapterId = 'ch2';
    this.state = M_STATES.DIALOGUE;
    this.activeDialogue = {
      npcId: 'chef_rohan',
      name: 'Chef Rohan',
      role: 'Confronted with Evidence',
      lines: NPC_DIALOGUES.chef_rohan.confrontedLines,
      index: 0,
      choices: null,
      pressLine: null,
      contradictionClues: null,
      hasPressed: true,
    };
    this._persistSave();
    this._emit(true);
  }

  completePuzzle(id) {
    this.audio.unlock();
    this.flags.hasNotebook = true;
    if (id === 'receipt') {
      this.puzzles.receiptAssembled = true;
      this.inspectedClues.add('delivery_receipt');
      this.inspectedClues.add('torn_receipt_half');
      if (!this.timelineEntries.some((t) => t.time === '19:05')) {
        this.timelineEntries.push(CLUES.delivery_receipt.timeline);
      }
      if (this.chapterId === 'prologue') {
        this.chapterId = 'ch1';
        this.venue.setDoorOpen('door_kitchen', true, -1.45);
      }
      this.audio.playStringLink();
      this._showToast('Receipt assembled! Private delivery arrived via Bakery Alley at 19:05.');
    } else if (id === 'keypad') {
      this.puzzles.chillerUnlocked = true;
      this.inspectedClues.add('fridge_alarm_log');
      if (!this.timelineEntries.some((t) => t.time === '19:12')) {
        this.timelineEntries.push(CLUES.fridge_alarm_log.timeline);
      }
      this.venue.setDoorOpen('door_corridor', true, -1.45);
      this.audio.playKeypadBeep(true);
      this._showToast('Chiller unlocked! Alarm silenced at 19:12 — door ajar for 38 seconds.');
    } else if (id === 'cctv') {
      this.puzzles.cctvScrubbed = true;
      this.inspectedClues.add('cctv_log');
      if (!this.timelineEntries.some((t) => t.time === '19:12–19:26')) {
        this.timelineEntries.push(CLUES.cctv_log.timeline);
      }
      this.venue.setDoorOpen('door_garden', true, -1.45);
      this.audio.playStringLink();
      this._showToast('Missing CCTV gap logged (19:12–19:26). Garden door unlocked!');
    }
    this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
    this.state = M_STATES.PLAYING;
    this._persistSave();
    this._emit(true);
  }

  ringReceptionBell() {
    this.audio.unlock();
    this.audio.playDeskBell();
    this.favors.bellRings = (this.favors.bellRings || 0) + 1;
    const n = this.favors.bellRings;
    const quips = [
      'Ding! Meera smiles politely from behind the desk.',
      'Ding-ding! “Yes, yes, happy birthday! Still only one cake secret at a time.”',
      'Ding-ding-ding! “Okay, fine: check the torn receipt and look west into Bakery Alley!”',
      '“Jeetu, if you break that brass bell I’m charging Jaiuu double.”',
    ];
    this._showToast(quips[Math.min(n - 1, quips.length - 1)]);
    this._persistSave();
    this._emit(true);
  }

  pressDialogue() {
    if (!this.activeDialogue || !this.activeDialogue.pressLine || this.activeDialogue.hasPressed) return;
    this.audio.playClick();
    this.activeDialogue.lines = [
      ...this.activeDialogue.lines,
      { speaker: this.activeDialogue.name, text: this.activeDialogue.pressLine },
    ];
    this.activeDialogue.hasPressed = true;
    this.activeDialogue.index = this.activeDialogue.lines.length - 1;
    this._emit(true);
  }

  presentEvidenceToNpc(clueId) {
    if (!this.activeDialogue) return { ok: false, message: 'No active conversation.' };
    const npc = NPC_DIALOGUES[this.activeDialogue.npcId];
    if (!npc) return { ok: false, message: 'Nothing to present right now.' };
    const clue = CLUES[clueId];
    const matches = Array.isArray(npc.contradictionClues) && npc.contradictionClues.includes(clueId);
    if (!matches) {
      this.audio.playKeypadBeep(false);
      const msg = `${npc.name}: “${clue?.title || 'That'} doesn’t really contradict what I said.”`;
      this._showToast(msg);
      this._emit(true);
      return { ok: false, message: msg };
    }
    this.audio.playStringLink();
    if (npc.id === 'chef_rohan') {
      this.flags.kitchenContradictionSolved = true;
      this.chapterId = 'ch2';
      this.venue.setDoorOpen('door_corridor', true, -1.45);
      if (!this.deductionLinks.includes('kitchen_lie')) {
        this.deductionLinks = [...this.deductionLinks, 'kitchen_lie'];
      }
      this.activeDialogue = {
        ...this.activeDialogue,
        role: 'Confronted with Evidence',
        lines: npc.confrontedLines,
        index: 0,
        choices: null,
        hasPressed: true,
      };
      this._showToast('Contradiction proved! Service Corridor unlocked.');
    } else if (npc.id === 'vikram') {
      this.venue.setDoorOpen('door_garden', true, -1.45);
      this.activeDialogue = {
        ...this.activeDialogue,
        lines: [
          ...this.activeDialogue.lines,
          { speaker: 'Vikram', text: 'Busted! Yep, I paused Camera 3 at 19:12 for Jaiuu. Garden door is wide open—go meet Jeetu the cow!' },
        ],
        index: this.activeDialogue.lines.length,
        hasPressed: true,
      };
      this._showToast('Vikram confessed! Head out to the sunlit Garden.');
    }
    this._persistSave();
    this._emit(true);
    return { ok: true, message: 'Evidence accepted!' };
  }

  connectDeductionCards(aId, bId) {
    if (!aId || !bId || aId === bId) return { ok: false, message: 'Pick two different cards.' };
    const pair = DEDUCTION_PAIRS.find(
      (p) => (p.a === aId && p.b === bId) || (p.a === bId && p.b === aId)
    );
    if (!pair) {
      this.audio.playKeypadBeep(false);
      return { ok: false, message: 'Those two clues do not connect directly yet. Try another pair.' };
    }
    if (this.deductionLinks.includes(pair.id)) {
      return { ok: true, message: 'Already linked on the board.' };
    }
    this.deductionLinks = [...this.deductionLinks, pair.id];
    this.audio.playStringLink();
    if (pair.id === 'kitchen_lie' && !this.flags.kitchenContradictionSolved) {
      this.flags.kitchenContradictionSolved = true;
      if (this.chapterId === 'ch1') this.chapterId = 'ch2';
      this.venue.setDoorOpen('door_corridor', true, -1.45);
    }
    if (pair.id === 'missing_time') {
      this.venue.setDoorOpen('door_garden', true, -1.45);
    }
    this._showToast(`Linked: ${pair.label}`);
    this._persistSave();
    this._emit(true);
    return { ok: true, message: pair.label };
  }

  capturePhotoBoothFrame(caption = 'Happy Birthday Jeetu') {
    this.audio.unlock();
    this.audio.playShutter();
    // Place Jeetu nicely inside the booth framing and render immediately before readback
    const prevX = this.player.x;
    const prevZ = this.player.z;
    const prevYaw = this.player.yaw;
    this.player.x = 19.6;
    this.player.z = -29.0;
    this.player.yaw = -Math.PI * 0.34;
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    this.camera.position.set(15.8, 1.55, -26.5);
    this.camera.lookAt(19.6, 1.05, -29.0);
    this.renderer.render(this.scene, this.camera);
    let dataUrl = '';
    try {
      dataUrl = this.canvas.toDataURL('image/jpeg', 0.72);
    } catch {
      dataUrl = '';
    }
    this.player.x = prevX;
    this.player.z = prevZ;
    this.player.yaw = prevYaw;
    if (dataUrl) {
      const next = [...this.photoFrames, { dataUrl, caption, ts: Date.now() }].slice(-3);
      this.photoFrames = next;
      this._showToast(`Photo ${next.length}/3 snapped — "${caption}"`);
      this._persistSave();
      this._emit(true);
    }
  }

  clearPhotoBoothFrames() {
    this.audio.playClick();
    this.photoFrames = [];
    this._persistSave();
    this._emit(true);
  }

  async downloadKeepsakeCard() {
    this.audio.playClick();
    const W = 900;
    const H = 1200;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    // Ivory parchment card background
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#b8893a';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.strokeStyle = 'rgba(168, 50, 62, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    // Header wax badge
    ctx.fillStyle = '#a8323e';
    ctx.beginPath();
    ctx.arc(W / 2, 128, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#faf6ee';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('J', W / 2, 129);

    ctx.fillStyle = '#a8323e';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('THE MARIGOLD HOTEL · KEEPSAKE EDITION', W / 2, 200);

    ctx.fillStyle = '#1e242b';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(BIRTHDAY_CARD.title, W / 2, 260);

    ctx.fillStyle = '#5d646b';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText(BIRTHDAY_CARD.subtitle, W / 2, 306);

    // Divider line
    ctx.strokeStyle = '#b8893a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 336);
    ctx.lineTo(W - 220, 336);
    ctx.stroke();

    // Wrapped paragraphs
    ctx.fillStyle = '#2d333a';
    ctx.font = '21px Georgia, serif';
    ctx.textAlign = 'left';
    let y = 382;
    const maxW = W - 180;
    const wrapDraw = (text) => {
      const words = text.split(' ');
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW) {
          ctx.fillText(line, 90, y);
          line = word;
          y += 31;
        } else {
          line = test;
        }
      }
      if (line) {
        ctx.fillText(line, 90, y);
        y += 31;
      }
      y += 16;
    };
    BIRTHDAY_CARD.paragraphs.forEach(wrapDraw);

    ctx.fillStyle = '#a8323e';
    ctx.font = 'italic bold 25px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(BIRTHDAY_CARD.signature, W - 90, y + 18);

    // Photo strip row if player snapped Courtyard Photo Booth shots
    const stripY = 740;
    if (this.photoFrames.length > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5d646b';
      ctx.font = '600 13px sans-serif';
      ctx.fillText('COURTYARD PHOTO BOOTH STRIP', W / 2, stripY - 22);
      const fw = 228;
      const fh = 240;
      const gap = 22;
      const totalW = this.photoFrames.length * fw + (this.photoFrames.length - 1) * gap;
      let startX = (W - totalW) / 2;
      for (const frame of this.photoFrames) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(startX - 8, stripY - 8, fw + 16, fh + 52);
        ctx.strokeStyle = 'rgba(184,137,58,0.5)';
        ctx.strokeRect(startX - 8, stripY - 8, fw + 16, fh + 52);
        await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const aspect = img.width / Math.max(1, img.height);
            let sw = img.width;
            let sh = img.height;
            if (aspect > fw / fh) sw = sh * (fw / fh);
            else sh = sw / (fw / fh);
            const sx = (img.width - sw) / 2;
            const sy = (img.height - sh) / 2;
            ctx.drawImage(img, sx, sy, sw, sh, startX, stripY, fw, fh);
            resolve();
          };
          img.onerror = resolve;
          img.src = frame.dataUrl;
        });
        ctx.fillStyle = '#1e242b';
        ctx.font = 'italic 15px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(frame.caption || 'Happy Birthday Jeetu', startX + fw / 2, stripY + fh + 24);
        startX += fw + gap;
      }
    }

    // Footer summary stats
    ctx.fillStyle = '#5d646b';
    ctx.font = '600 14px sans-serif';
    ctx.textAlign = 'center';
    const statText = `Clues Inspected: ${this.inspectedClues.size}   ·   Deduction Links: ${this.deductionLinks.length}/4   ·   Bell Rings: ${this.favors.bellRings || 0}`;
    ctx.fillText(statText, W / 2, H - 82);

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'Jeetu_Birthday_Keepsake.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    this._showToast('Keepsake birthday card downloaded!');
  }

  _showToast(msg) {
    this.toast = msg;
    this._toastTimer = 3.4;
  }

  _syncLightingForZone(zoneId, snap = false) {
    const z = ZONES[zoneId] || ZONES.street;
    this.scene.fog = null;
    this.scene.background.setHex(z.bgColor);
    // Crisp bright daylight boutique hotel lighting — zero fog, zero bloom, zero glow
    if (zoneId === 'rooftop') {
      this.hemi.color.setHex(0xb8dcfa);
      this.hemi.groundColor.setHex(0xa89275);
      this.hemi.intensity = 1.28;
      this.sun.color.setHex(0xfff1d6);
      this.sun.intensity = 1.95;
    } else if (['lobby', 'prep_room', 'bookshop', 'florist', 'cafe', 'tailor', 'curiosity_shop', 'guildhall', 'toy_shop', 'music_shop', 'gelato_shop'].includes(zoneId)) {
      this.hemi.color.setHex(0xdfeefb);
      this.hemi.groundColor.setHex(0xb3a188);
      this.hemi.intensity = 1.28;
      this.sun.color.setHex(0xfff5e3);
      this.sun.intensity = 1.52;
    } else if (zoneId === 'kitchen' || zoneId === 'corridor') {
      this.hemi.color.setHex(0xdcebf2);
      this.hemi.groundColor.setHex(0x8e918c);
      this.hemi.intensity = 1.16;
      this.sun.color.setHex(0xf5f9fa);
      this.sun.intensity = 1.22;
    } else {
      this.hemi.color.setHex(0xb8dcfa);
      this.hemi.groundColor.setHex(0x9c8f7d);
      this.hemi.intensity = 1.24;
      this.sun.color.setHex(0xfff4de);
      this.sun.intensity = 1.88;
    }
    const keep = new Set([zoneId]);
    if (zoneId === 'street') { keep.add('lobby'); keep.add('bakery_alley'); }
    if (zoneId === 'bakery_alley') { keep.add('street'); keep.add('kitchen'); }
    if (zoneId === 'lobby') { keep.add('street'); keep.add('kitchen'); }
    if (zoneId === 'kitchen') { keep.add('bakery_alley'); keep.add('corridor'); }
    if (zoneId === 'corridor') { keep.add('kitchen'); keep.add('garden'); }
    if (zoneId === 'garden') { keep.add('courtyard'); }
    if (zoneId === 'courtyard') { keep.add('garden'); }
    if (zoneId === 'prep_room') keep.add('lobby');
    Object.entries(this.venue.zoneLights).forEach(([zid, list]) => {
      list.forEach((l) => { l.visible = keep.has(zid); });
    });
    if (snap) {
      this._curCamLook.set(this.player.x, this.player.y + 1.5, this.player.z);
    }
  }

  _findNearbyInteractable() {
    if (this.state !== M_STATES.PLAYING) return null;
    const { x, y, z } = this.player;
    let best = null;
    let bestD = Infinity;

    // 0. Asgard Phase 1 is an exterior floating-continent showcase (no ground walk interactables yet)
    if (this.worldMode === 'planet_roam') {
      return null;
    }

    // 0b. Check Grand Railway Station Train Boarding Door
    if (this.worldMode === 'village') {
      const dTrain = Math.hypot(x - PLATFORM_BOARD_POS.x, z - PLATFORM_BOARD_POS.z);
      if (dTrain < 5.2 && Math.abs(y - 0.95) < 1.6) {
        return {
          kind: 'board_train',
          id: 'board_train',
          label: 'Board · Royal Space Express to Asgard',
        };
      }
    }

    // 1. Check Clues
    for (const c of Object.values(CLUES)) {
      if (this.inspectedClues.has(c.id)) {
        // Still allow opening an unsolved puzzle via either clue object
        const pendingPuzzle =
          (c.puzzle === 'receipt' && !this.puzzles.receiptAssembled) ||
          (c.puzzle === 'keypad' && !this.puzzles.chillerUnlocked) ||
          (c.puzzle === 'cctv' && !this.puzzles.cctvScrubbed);
        if (!pendingPuzzle) continue;
      }
      if (c.id === 'silver_key' && this.flags.hasSilverKey) continue;
      if (Math.abs(y - (c.zone === 'prep_room' ? 5.2 : 0)) > 2.2) continue;
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < (c.interactRadius || 3.1) && d < bestD) {
        bestD = d;
        const verb = c.puzzle && (
          (c.puzzle === 'receipt' && !this.puzzles.receiptAssembled) ||
          (c.puzzle === 'keypad' && !this.puzzles.chillerUnlocked) ||
          (c.puzzle === 'cctv' && !this.puzzles.cctvScrubbed)
        ) ? 'Solve' : 'Inspect';
        best = { kind: 'clue', id: c.id, label: `${verb} · ${c.title}`, data: c };
      }
    }

    // 2. Check Mini-Favors (Brass Desk Bell, Bakery Alley Espresso Tin, Garden Apple Crate)
    if (Math.abs(y) < 1.5) {
      const dBell = Math.hypot(x - -1.3, z - 6.72);
      if (dBell < 2.6 && dBell < bestD) {
        bestD = dBell;
        best = { kind: 'bell', id: 'desk_bell', label: 'Ring Brass Desk Bell' };
      }
      if (!this.favors.hasEspresso && !this.favors.espressoDelivered) {
        const dEsp = Math.hypot(x - -20.2, z - 21.8);
        if (dEsp < 3.0 && dEsp < bestD) {
          bestD = dEsp;
          best = { kind: 'espresso', id: 'espresso_tin', label: 'Pick Up Espresso Tin' };
        }
      }
      if (!this.favors.hasApple && !this.favors.appleGiven) {
        const dApp = Math.hypot(x - -13.8, z - -25.2);
        if (dApp < 3.0 && dApp < bestD) {
          bestD = dApp;
          best = { kind: 'apple', id: 'orchard_apple', label: 'Pick Up Orchard Apple' };
        }
      }
      const dBooth = Math.hypot(x - 19.6, z - -29.0);
      if (dBooth < 3.4 && dBooth < bestD) {
        bestD = dBooth;
        best = { kind: 'photo_booth', id: 'photo_booth', label: 'Step into Photo Booth' };
      }
    }

    // 3. Check NPCs & Cow
    for (const npc of Object.values(NPC_DIALOGUES)) {
      if (Math.abs(y - (npc.y || 0)) > 2.2) continue;
      const d = Math.hypot(x - npc.x, z - npc.z);
      if (d < 3.4 && d < bestD) {
        bestD = d;
        const suffix =
          npc.id === 'chef_rohan' && this.favors.hasEspresso ? ' (Give Espresso)' :
          npc.id === 'cow_jeetu' && this.favors.hasApple ? ' (Offer Apple)' : '';
        best = { kind: 'npc', id: npc.id, label: `Talk · ${npc.name}${suffix}`, data: npc };
      }
    }

    // 4. Check Locked Event-Prep Door (Upper Landing)
    if (y >= 3.5 && y < 7.5 && Math.hypot(x - 19.0, z - -12.0) < 3.0 && !this.flags.hasSilverKey) {
      best = { kind: 'locked_door', id: 'door_prep', label: 'Locked · Needs Silver Key' };
    } else if (y >= 3.5 && y < 7.5 && Math.hypot(x - 19.0, z - -12.0) < 3.0 && this.flags.hasSilverKey && !this.venue.doors.get('door_prep')?.isOpen) {
      best = { kind: 'open_door', id: 'door_prep', label: 'Unlock Event-Prep Room' };
    }

    // 5. Rooftop Finale trigger with Jaiuu
    if (y >= 8.2 && Math.hypot(x - 0, z - -3.5) < 4.5 && !this.flags.finaleComplete) {
      best = { kind: 'finale', id: 'jaiuu', label: 'Talk to Jaiuu' };
    }

    // 6. Expanded Town Collectibles & Fun Props (Golden Stamps, Gelato, Piano, Carousel, Scenic Benches)
    if (Math.abs(y) < 2.2) {
      for (const s of GOLDEN_STAMPS) {
        if (this.collectedStamps.includes(s.id)) continue;
        const d = Math.hypot(x - s.x, z - s.z);
        if (d < 3.0 && d < bestD) {
          bestD = d;
          best = { kind: 'stamp', id: s.id, label: `Stamp · ${s.title}`, data: s };
        }
      }
      const dGelato = Math.hypot(x - 47.0, z - 46.2);
      if (dGelato < 3.2 && dGelato < bestD) {
        bestD = dGelato;
        best = {
          kind: 'gelato',
          id: 'gelato_counter',
          label: this.wardrobe.holdingGelato ? 'Put Away Gelato Cone' : 'Grab Birthday Gelato Scoop',
        };
      }
      const dPiano = Math.hypot(x - -64.6, z - 48.0);
      if (dPiano < 3.2 && dPiano < bestD) {
        bestD = dPiano;
        best = { kind: 'piano', id: 'music_piano', label: 'Play Piano Chord' };
      }
      const dCar = Math.hypot(x - -4.0, z - 66.5);
      if (dCar < 7.4 && dCar < bestD) {
        bestD = dCar;
        best = {
          kind: 'carousel',
          id: 'carousel_ride',
          label: this.carouselRide ? 'Exit Carousel View' : 'Ride Carousel View',
        };
      }
      for (const b of SCENIC_BENCHES) {
        const d = Math.hypot(x - b.x, z - b.z);
        if (d < 2.5 && d < bestD) {
          bestD = d;
          best = {
            kind: 'bench',
            id: b.id,
            label: this.activeBenchView?.id === b.id ? 'Stand Up' : `Rest · ${b.label}`,
            data: b,
          };
        }
      }
      // 6a. Grand City Interactive Street Cafe Seating & Wishing Fountains
      if (this.grandCities) {
        for (const s of this.grandCities.interactiveSeats || []) {
          const ds = Math.hypot(x - s.x, z - s.z);
          if (ds < 2.8 && ds < bestD) {
            bestD = ds;
            best = {
              kind: 'bench',
              id: s.id,
              label: this.activeBenchView?.id === s.id ? 'Stand Up' : `Sit · ${s.label}`,
              data: s,
            };
          }
        }
        for (const fn of this.grandCities.interactiveFountains || []) {
          const df = Math.hypot(x - fn.x, z - fn.z);
          if (df < fn.radius + 2.2 && df < bestD) {
            bestD = df;
            best = {
              kind: 'wishing_fountain',
              id: fn.id,
              label: `Toss Coin · ${fn.name}`,
              data: fn,
            };
          }
        }
      }
      // 6a-2. Yggdrasil Sakura World Tree Wish Ribbon Altar
      if (this.worldTree) {
        const dAltar = Math.hypot(x - WISH_ALTAR_POS.x, z - WISH_ALTAR_POS.z);
        if (dAltar < 4.6 && dAltar < bestD) {
          bestD = dAltar;
          best = {
            kind: 'wish_altar',
            id: 'yggdrasil_wish_altar',
            label: 'Hang Wish Ribbon · World Tree Altar',
          };
        }
      }
      // 6b. Armory Weapons & Ammo Refill Crates
      for (const w of Object.values(ARMORY_WEAPONS)) {
        const d = Math.hypot(x - w.pedestal.x, z - w.pedestal.z);
        if (d < 2.6 && d < bestD) {
          bestD = d;
          best = {
            kind: 'weapon',
            id: w.id,
            label: this.equippedWeaponId === w.id ? `Holster · ${w.shortName}` : `Equip · ${w.name}`,
            data: w,
          };
        }
      }
      const dAmmo = Math.hypot(x - -62.2, z - -2.4);
      if (dAmmo < 2.8 && dAmmo < bestD && this.equippedWeaponId) {
        bestD = dAmmo;
        best = {
          kind: 'ammo_refill',
          id: 'ammo_crates',
          label: 'Reload & Top Up Ammo',
        };
      }
      // 6c. Free Birthday Store Gifts & Library Books (ordered by Jaiuu for Jeetu!)
      for (const g of STORE_GIFTS) {
        const d = Math.hypot(x - g.x, z - g.z);
        if (d < 2.6 && d < bestD) {
          bestD = d;
          best = {
            kind: 'store_gift',
            id: g.id,
            label: g.label,
            data: g,
          };
        }
      }
      // 6d. Inter-City Commuter Tram Platforms & Live Tram Boarding
      if (this.interCityTransit && !this.tramRide.active) {
        const dTram = Math.hypot(x - this.interCityTransit.tramPos.x, z - this.interCityTransit.tramPos.z);
        if (dTram < 8.5 && dTram < bestD) {
          bestD = dTram;
          best = {
            kind: 'board_tram',
            id: 'intercity_tram',
            label: `Board Inter-City Tram · Next: ${this.interCityTransit.getNextStop().name}`,
          };
        } else {
          for (const st of TRAM_STOPS) {
            const ds = Math.hypot(x - st.exit.x, z - st.exit.z);
            if (ds < 4.5 && ds < bestD) {
              bestD = ds;
              best = {
                kind: 'board_tram',
                id: `tram_stop_${st.id}`,
                label: `Board Inter-City Tram · ${st.name}`,
              };
            }
          }
        }
      }
      // 7. Drivable Supercars & Italian Scooters!
      if (!this.activeVehicle && this.venue.vehicles) {
        for (const v of this.venue.vehicles) {
          const range = v.spec.kind === 'supercar' ? 3.4 : 2.5;
          const d = Math.hypot(x - v.x, z - v.z);
          if (d < range && d < bestD) {
            bestD = d;
            best = {
              kind: 'vehicle',
              id: v.spec.id,
              label: `${v.spec.kind === 'supercar' ? 'Drive' : 'Ride'} · ${v.spec.name}`,
              data: v,
            };
          }
        }
      }
    }

    return best;
  }

  setDriveInput(partial = {}) {
    this.driveInput = { ...this.driveInput, ...partial };
  }

  setBoostHeld(held) {
    this.manualBoostHeld = Boolean(held);
  }

  setSprintHeld(held) {
    this.sprintHeld = Boolean(held);
  }

  enterVehicle(vehicle) {
    if (!vehicle) return;
    this.audio.unlock();
    this.activeBenchView = null;
    this.carouselRide = false;
    this.holsterWeapon(true);
    this.activeVehicle = vehicle;
    const seatedScale = vehicle.spec.kind === 'supercar' ? (vehicle.spec.openTop ? 0.55 : 0.46) : 0.61;
    this.jeetuRig.root.scale.setScalar(seatedScale);
    this.vehicleCamMode = 'chase';
    this._camFollowOffsetYaw = 0;
    this.vehLookYaw = 0;
    this.vehLookPitch = 0;
    this.driveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.audio.startEngine(vehicle.spec.kind);
    this._showToast(
      `Seated in ${vehicle.spec.name} — ${vehicle.spec.kind === 'supercar' ? 'W/S drive · A/D steer · Space drift · H horn · C cam · E exit' : 'Tap pedals or WASD to cruise!'}`
    );
    this._emit(true);
  }

  exitVehicle() {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    v.speed = 0;
    v.steer = 0;
    this.activeVehicle = null;
    this.vehLookYaw = 0;
    this.vehLookPitch = 0;
    this.jeetuRig.root.scale.setScalar(0.61);
    this.driveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.audio.stopEngine();
    this.audio.playClick();
    // Place Jeetu safely beside the driver side
    const sideOff = v.spec.kind === 'supercar' ? -1.65 : -1.0;
    const ex = v.x + Math.cos(v.yaw) * sideOff;
    const ez = v.z - Math.sin(v.yaw) * sideOff;
    const safe = this._resolveCollisions(ex, ez, 0);
    this.player.x = safe.x;
    this.player.z = safe.z;
    this.player.y = 0;
    this.player.yaw = v.yaw;
    this.player.speed = 0;
    if (this.camera.fov !== 56) {
      this.camera.fov = 56;
      this.camera.updateProjectionMatrix();
    }
    this._emit(true);
  }

  honkVehicle() {
    if (!this.activeVehicle) return;
    this.audio.unlock();
    this.audio.playHorn(this.activeVehicle.spec.kind);
  }

  toggleVehicleCamera() {
    if (!this.activeVehicle) return;
    this.audio.playClick();
    this.vehicleCamMode = this.vehicleCamMode === 'chase' ? 'cockpit' : 'chase';
    this._emit(true);
  }

  _applyWardrobe() {
    if (!this.jeetuRig?.setWardrobe) return;
    const pal = WARDROBE_PALETTES.find((p) => p.id === this.wardrobe.paletteId) || WARDROBE_PALETTES[0];
    this.jeetuRig.setWardrobe({
      jacketColor: pal.jacketColor,
      scarfColor: pal.scarfColor,
      hat: this.wardrobe.hat,
      holdingGelato: this.wardrobe.holdingGelato,
    });
    if (this._fpsArms) {
      this._fpsArms.setJacketColor(pal.jacketColor);
    }
  }

  setWardrobe(partial = {}) {
    this.audio.unlock();
    this.audio.playClick();
    this.wardrobe = { ...this.wardrobe, ...partial };
    this._applyWardrobe();
    this._persistSave();
    this._emit(true);
  }

  _syncRacingProps() {
    this.venue?.grandPrix?.syncStars(this.trackStars);
    this.venue?.vehicleBuilder?.setTrackLivery(Boolean(this.trackQuestComplete && this.trackLiveryOn));
  }

  setTrackLivery(on) {
    if (!this.trackQuestComplete) return;
    this.audio.unlock();
    this.audio.playClick();
    this.trackLiveryOn = Boolean(on);
    this._syncRacingProps();
    this._persistSave();
    this._emit(true);
  }

  spawnSupercarAtTrack() {
    const car = this.venue?.vehicles?.find((v) => v.spec.kind === 'supercar');
    if (!car) return;
    car.x = -12.0;
    car.z = 96.0;
    car.yaw = Math.PI / 2;
    car.speed = 0;
    car.steer = 0;
    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.yaw;
    this.zoneId = 'grand_prix';
    this.lapRunning = false;
    this.currentLapMs = 0;
    this.nextCheckpoint = 0;
    this.sectorDeltaMs = null;
    this._curGhost = [];
    this._countdownTimer = 3.2;
    this._countdownStep = 0;
    this._goGreenTimer = 0;
    this.venue?.grandPrix?.setGantryCountdown(0, false);
    this.enterVehicle(car);
    this._syncLightingForZone('grand_prix', true);
    this._showToast('Grid Start! Wait for the 5 lights to turn GREEN...');
    this._emit(true);
  }

  resetVehicleOnTrack() {
    const v = this.activeVehicle;
    const gp = this.venue?.grandPrix;
    if (!v || !gp) return;
    const { sample } = gp.getNearestTrackSample(v.x, v.z);
    if (!sample) return;
    v.x = sample.x;
    v.z = sample.z;
    v.yaw = Math.atan2(sample.tx, sample.tz);
    v.speed = 0;
    v.steer = 0;
    v.group.position.set(v.x, 0, v.z);
    v.group.rotation.y = v.yaw;
    this.audio.playResetChime();
    this._showToast('Reset cleanly to track center!');
    this._emit(true);
  }

  cycleCarouselSpeed() {
    this.audio.unlock();
    this.audio.playClick();
    if (this.venue.sectors?.cycleCarouselSpeed) {
      this.carouselSpeed = this.venue.sectors.cycleCarouselSpeed();
      const label = this.carouselSpeed > 1.5 ? 'Festive Fast' : this.carouselSpeed < 0.7 ? 'Gentle Waltz' : 'Classic Pace';
      this._showToast(`Carousel speed: ${label}`);
      this._emit(true);
    }
  }

  setPhotoMode(on) {
    this.audio.unlock();
    this.audio.playClick();
    this.photoMode = Boolean(on);
    this._emit(true);
  }

  capturePhotoModePng() {
    this.audio.unlock();
    this.audio.playShutter();
    this.renderer.render(this.scene, this.camera);
    try {
      const url = this.canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `jeetu-marigold-town-${Date.now()}.png`;
      a.click();
      this._showToast('Saved postcard screenshot (PNG)!');
    } catch {
      this._showToast('Screenshot could not be saved.');
    }
  }

  triggerInteract() {
    this.audio.unlock();
    if (this.activeVehicle) {
      this.exitVehicle();
      return;
    }
    if (this.tramRide.active) {
      this.exitTram();
      return;
    }
    const target = this._findNearbyInteractable();
    if (!target) return;

    if (target.kind === 'board_tram') {
      this.boardTram();
      return;
    }
    if (target.kind === 'board_train') {
      this.boardTrain();
      return;
    }
    if (target.kind === 'planet_return') {
      this.returnFromPlanet();
      return;
    }
    if (target.kind === 'planet_jaiuu') {
      this.reunionMet = true;
      this.reunionCardOpen = true;
      this.railwaySpace.setReunionWave(true);
      this.audio.playReunionChime();
      this._showToast('Jaiuu lowers his watch and smiles wide: “You made it, Jeetu! Happy Birthday!”');
      this._emit(true);
      return;
    }
    if (target.kind === 'vehicle') {
      this.enterVehicle(target.data);
      return;
    }
    if (target.kind === 'bell') {
      this.ringReceptionBell();
      return;
    }
    if (target.kind === 'espresso') {
      this.favors.hasEspresso = true;
      this._syncFavorProps();
      this.audio.playClueFound();
      this._showToast('Picked up Chef Rohan’s Espresso Tin! Bring it to the kitchen.');
      this._persistSave();
      this._emit(true);
      return;
    }
    if (target.kind === 'apple') {
      this.favors.hasApple = true;
      this._syncFavorProps();
      this.audio.playClueFound();
      this._showToast('Picked up a crisp Orchard Apple! Offer it to Jeetu the cow.');
      this._persistSave();
      this._emit(true);
      return;
    }
    if (target.kind === 'photo_booth') {
      this.audio.playClick();
      this.player.x = 19.6;
      this.player.z = -29.0;
      this.player.yaw = -Math.PI * 0.34;
      this.state = M_STATES.PHOTO_BOOTH;
      this._emit(true);
      return;
    }
    if (target.kind === 'locked_door') {
      this._showToast('Locked. Check the garden greenhouse for the small silver key.');
      this.audio.playClick();
      return;
    }
    if (target.kind === 'open_door') {
      this.venue.setDoorOpen('door_prep', true, -1.4);
      this.audio.playDoorOpen();
      this._showToast('Silver key turned — Event-Prep Room unlocked.');
      return;
    }
    if (target.kind === 'finale') {
      this._startRooftopFinale();
      return;
    }
    if (target.kind === 'stamp') {
      const s = target.data;
      if (!this.collectedStamps.includes(s.id)) {
        this.collectedStamps = [...this.collectedStamps, s.id];
        this.venue.life?.syncCollectedStamps?.(this.collectedStamps);
        this.audio.playStampChime();
        const doneAll = this.collectedStamps.length >= GOLDEN_STAMPS.length;
        if (doneAll) {
          this.wardrobe = { ...this.wardrobe, hat: 'tiara' };
          this._applyWardrobe();
          this._showToast(`All 4 Golden Stamps collected! Unlocked Jeetu’s Birthday Tiara!`);
        } else {
          this._showToast(`Stamped: ${s.title} (${this.collectedStamps.length}/${GOLDEN_STAMPS.length})`);
        }
        this._persistSave();
        this._emit(true);
      }
      return;
    }
    if (target.kind === 'gelato') {
      const next = !this.wardrobe.holdingGelato;
      this.wardrobe = { ...this.wardrobe, holdingGelato: next };
      this._applyWardrobe();
      this.audio.playClueFound();
      this._showToast(next ? 'Fresh strawberry-pistachio gelato cone in hand!' : 'Finished your gelato cone!');
      this._persistSave();
      this._emit(true);
      return;
    }
    if (target.kind === 'piano') {
      this.audio.playPianoChord(this.pianoStep);
      this.pianoStep = (this.pianoStep + 1) % 4;
      this._showToast('Warm piano chords echo through the Violin Shop.');
      return;
    }
    if (target.kind === 'carousel') {
      this.carouselRide = !this.carouselRide;
      this.seatLookYaw = 0;
      this.seatLookPitch = 0;
      this.audio.playClick();
      this._showToast(this.carouselRide ? 'Carousel view active — drag to look 360° · press E or Esc to hop off.' : 'Stepped back onto Festival Square.');
      this._emit(true);
      return;
    }
    if (target.kind === 'bench') {
      const b = target.data;
      this.activeBenchView = this.activeBenchView?.id === b.id ? null : b;
      this.seatLookYaw = 0;
      this.seatLookPitch = 0;
      this.audio.playClick();
      this._showToast(this.activeBenchView ? `Relaxing — ${b.label}. Drag to look 360° · move or E to stand.` : 'Stood up.');
      this._emit(true);
      return;
    }
    if (target.kind === 'wishing_fountain') {
      const fn = target.data;
      this.grandCities?.triggerFountainWish(fn);
      this.audio.playFountainWish?.();
      this._showToast(`You tossed a wish coin into ${fn.name}!`);
      this._emit(true);
      return;
    }
    if (target.kind === 'wish_altar') {
      this.wishAltarOpen = true;
      this.audio.playClick();
      this._emit(true);
      return;
    }
    if (target.kind === 'weapon') {
      const w = target.data;
      if (this.equippedWeaponId === w.id) {
        this.holsterWeapon();
      } else {
        this.equipWeapon(w.id);
      }
      return;
    }
    if (target.kind === 'ammo_refill') {
      this.reloadWeapon(true);
      return;
    }
    if (target.kind === 'store_gift') {
      const g = target.data;
      if (g.kind === 'book') {
        const book = BIRTHDAY_BOOKS[this.bookIdx % BIRTHDAY_BOOKS.length];
        this.bookIdx += 1;
        this.activeBook = book;
        this.audio.playClick();
        this._emit(true);
        return;
      }
      if (g.kind === 'whistle') {
        this.audio.playWhistle();
      } else if (g.kind === 'charter') {
        this.audio.playStampChime();
      } else {
        this.audio.playGiftChime();
      }
      if (g.kind === 'cupcake') {
        this.cupcakesCollected += 1;
      }
      this._showToast(g.toast);
      this._emit(true);
      return;
    }
    if (target.kind === 'clue') {
      const c = target.data;
      this.inspectedClues.add(c.id);
      this.flags.hasNotebook = true;
      if (c.timeline && !this.timelineEntries.some((t) => t.time === c.timeline.time)) {
        this.timelineEntries.push(c.timeline);
      }
      if (c.puzzle === 'receipt' && !this.puzzles.receiptAssembled) {
        this.audio.playClick();
        this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
        this.state = M_STATES.PUZZLE_RECEIPT;
        this._persistSave();
        this._emit(true);
        return;
      }
      if (c.puzzle === 'keypad' && !this.puzzles.chillerUnlocked) {
        this.audio.playClick();
        this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
        this.state = M_STATES.PUZZLE_KEYPAD;
        this._persistSave();
        this._emit(true);
        return;
      }
      if (c.puzzle === 'cctv' && !this.puzzles.cctvScrubbed) {
        this.audio.playClick();
        this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
        this.state = M_STATES.PUZZLE_CCTV;
        this._persistSave();
        this._emit(true);
        return;
      }
      if (c.id === 'silver_key') {
        this.flags.hasSilverKey = true;
        this.audio.playKeyPickup();
        this.chapterId = 'ch4';
      } else {
        this.audio.playClueFound();
      }
      if (c.id === 'jaiuu_note_lobby' && this.chapterId === 'prologue') {
        this.chapterId = 'ch1';
        this.venue.setDoorOpen('door_kitchen', true, -1.45);
      }
      if (c.id === 'jaiuu_note_corridor' && this.chapterId === 'ch2') {
        this.chapterId = 'ch3';
        this.venue.setDoorOpen('door_garden', true, -1.45);
      }
      if (c.id === 'prep_timeline') {
        this.flags.prepSolved = true;
        this.chapterId = 'finale';
      }
      this.venue.syncClueMarkers(this.inspectedClues, this.chapterId, this.flags.hasSilverKey);
      this.activeClue = c;
      this.state = M_STATES.INSPECT;
      this._persistSave();
      this._emit(true);
      return;
    }
    if (target.kind === 'npc') {
      const npc = target.data;
      const firstTime = !this.talkedNpcs.has(npc.id);
      this.talkedNpcs.add(npc.id);
      this.flags.hasNotebook = true;
      let lines = firstTime ? npc.lines : (npc.repeatLines || npc.lines);
      if (npc.id === 'chef_rohan' && this.favors.hasEspresso && !this.favors.espressoDelivered) {
        this.favors.hasEspresso = false;
        this.favors.espressoDelivered = true;
        this.audio.playClueFound();
        lines = npc.espressoLines;
        this._showToast('Delivered the espresso tin! Chef Rohan is suddenly chatty.');
      } else if (npc.id === 'chef_rohan' && this.flags.kitchenContradictionSolved) {
        lines = npc.confrontedLines;
      }
      if (npc.id === 'vikram' && this.chapterId === 'ch2') {
        this.venue.setDoorOpen('door_corridor', true, -1.45);
      }
      if (npc.id === 'cow_jeetu') {
        this.flags.cowMet = true;
        this.audio.playMoo();
        this.audio.playCowBell();
        if (this.favors.hasApple && !this.favors.appleGiven) {
          this.favors.hasApple = false;
          this.favors.appleGiven = true;
          lines = npc.appleLines;
          this._showToast('Jeetu the cow loved the crisp orchard apple!');
        }
        if (this.chapterId === 'ch3' && !this.flags.hasSilverKey) {
          this.venue.syncClueMarkers(this.inspectedClues, 'ch3', false);
        }
      }
      if (npc.id === 'meera') {
        this.venue.setDoorOpen('door_kitchen', true, -1.45);
      }
      this.activeDialogue = {
        npcId: npc.id,
        name: npc.name,
        role: npc.role,
        lines,
        index: 0,
        choices: firstTime ? (npc.choices || null) : null,
        pressLine: npc.pressLine || null,
        contradictionClues: npc.contradictionClues || null,
        hasPressed: false,
      };
      this.state = M_STATES.DIALOGUE;
      this._persistSave();
      this._emit(true);
    }
  }

  closeInspect() {
    this.audio.playClick();
    this.activeClue = null;
    this.state = M_STATES.PLAYING;
    // Automatically open corridor once player has enough kitchen clues + spoke to Rohan
    if (this.chapterId === 'ch1' && !this.flags.kitchenContradictionSolved) {
      const kCount = ['frosting_smear', 'broken_seal', 'fridge_alarm_log'].filter((id) => this.inspectedClues.has(id)).length;
      if (kCount >= 2 && this.talkedNpcs.has('chef_rohan')) {
        this.venue.setDoorOpen('door_corridor', true, -1.45);
        this._showToast('Kitchen contradiction ready! Open your Notebook (N) to confront Chef Rohan.');
      }
    }
    if (this.chapterId === 'ch2' && this.inspectedClues.has('cctv_log')) {
      this.venue.setDoorOpen('door_garden', true, -1.45);
    }
    this._emit(true);
  }

  advanceDialogue() {
    if (!this.activeDialogue) return;
    this.audio.playClick();
    if (this.activeDialogue.index + 1 < this.activeDialogue.lines.length) {
      this.activeDialogue.index++;
      this._emit(true);
      return;
    }
    const npcId = this.activeDialogue.npcId;
    this.activeDialogue = null;
    if (this._finalePhase === 'talk') {
      this._finalePhase = 'hug';
      this._finaleTimer = 0;
      this.state = M_STATES.FINALE_CUTSCENE;
      this.audio.startRooftopMusic();
      this._emit(true);
      return;
    }
    this.state = M_STATES.PLAYING;
    if (npcId === 'chef_rohan' && !this.flags.kitchenContradictionSolved) {
      const kCount = ['frosting_smear', 'broken_seal', 'fridge_alarm_log'].filter((id) => this.inspectedClues.has(id)).length;
      if (kCount >= 2) this._showToast('Open your Notebook (N) to compare Chef Rohan’s denial with the evidence.');
    }
    if (npcId === 'chef_rohan' && this.flags.kitchenContradictionSolved) {
      this.venue.setDoorOpen('door_corridor', true, -1.45);
      this._showToast('Service Corridor unlocked. Follow the damp trolley tracks north!');
    }
    this._emit(true);
  }

  pickDialogueChoice(choice) {
    if (!this.activeDialogue) return;
    this.audio.playClick();
    this.activeDialogue.lines = [...this.activeDialogue.lines, { speaker: this.activeDialogue.name, text: choice.reply }];
    this.activeDialogue.choices = null;
    this.activeDialogue.index = this.activeDialogue.lines.length - 1;
    this._emit(true);
  }

  _startRooftopFinale() {
    this._finalePhase = 'talk';
    this._finaleTimer = 0;
    this.player.x = 0; this.player.z = 0.6; this.player.y = 9.8; this.player.yaw = Math.PI;
    this.jaiuuRig.root.position.set(0, 9.8, -0.6);
    this.jaiuuRig.root.rotation.y = 0;
    this.state = M_STATES.DIALOGUE;
    this.activeDialogue = {
      npcId: 'jaiuu',
      name: 'Jaiuu',
      role: 'Very Guilty Best Friend',
      lines: FINALE_EXCHANGE,
      index: 0,
      choices: null,
    };
    this._emit(true);
  }

  blowCandles() {
    if (!this.candlesLit) return;
    this.candlesLit = false;
    this.audio.playBlowCandle();
    this.audio.playBirthdayMelody();
    this._finalePhase = 'slice';
    this.state = M_STATES.FINALE_SLICE;
    this._emit(true);
  }

  cutFirstSlice() {
    if (this.cakeSliced) return;
    this.cakeSliced = true;
    this.audio.playCakeSlice();
    this.audio.playFirework();
    this.flags.finaleComplete = true;
    this.chapterId = 'explore';
    this._finalePhase = 'done';
    this.state = M_STATES.FINALE_CARD;
    this._persistSave();
    this._emit(true);
  }

  enterExploreMode() {
    this.audio.playClick();
    this.state = M_STATES.PLAYING;
    this.audio.startRooftopMusic();
    this._showToast('Relaxed Exploration Mode unlocked — jump between any room from Rooms.');
    this._emit(true);
  }

  _resolveCollisions(nx, nz, curY) {
    if (this.worldMode === 'planet_roam') {
      let x = THREE.MathUtils.clamp(nx, -36, 36);
      let z = THREE.MathUtils.clamp(nz, -42, 22);
      // Keep out of deep turquoise lake
      const dl = Math.hypot(x - 19, z + 10);
      if (dl < 11.4 && dl > 0.01) {
        x = 19 + ((x - 19) / dl) * 11.4;
        z = -10 + ((z + 10) / dl) * 11.4;
      }
      return { x, z };
    }
    const r = 0.28;
    let x = THREE.MathUtils.clamp(nx, -292.0, 154.0);
    let z = THREE.MathUtils.clamp(nz, -252.0, 128.0);
    for (const c of this.venue.colliders) {
      if (curY + 1.6 < c.y0 || curY > c.y1) continue;
      // Skip unlocked Prep door opening
      if (c.tag === 'door_prep') continue;
      const cx = THREE.MathUtils.clamp(x, c.x0, c.x1);
      const cz = THREE.MathUtils.clamp(z, c.z0, c.z1);
      const dx = x - cx;
      const dz = z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < r) {
        if (dist > 0.0001) {
          x = cx + (dx / dist) * r;
          z = cz + (dz / dist) * r;
        } else {
          x += r;
        }
      }
    }
    return { x, z };
  }

  _resolveVehicleCollisions(nx, nz, v) {
    const r = v.spec.radius;
    let x = THREE.MathUtils.clamp(nx, -292.0, 154.0);
    let z = THREE.MathUtils.clamp(nz, -252.0, 128.0);
    // Skip ground-level canal & GP guardrails cleanly when driving across elevated overpass bridges!
    const onOverpass = Boolean(this.interCityTransit?.isOnElevatedBridge(x, z));
    // Keep vehicles out of deep canal water outside the limestone arch bridge (x: 54..66, z: 26..34)
    const onBridge = z >= 25.4 && z <= 34.6;
    if (!onOverpass && !onBridge && x > 54.0 - r && x < 66.0 + r && z > 11.0 && z < 52.5) {
      if (v.x <= 54.0 - r + 0.5) x = 54.0 - r;
      else if (v.x >= 66.0 + r - 0.5) x = 66.0 + r;
    }
    // Smooth outer/inner guardrail sliding ONLY when on ground near the Grand Prix circuit
    const gp = this.venue?.grandPrix;
    if (gp && !onOverpass) {
      const { sample, dist } = gp.getNearestTrackSample(x, z);
      if (sample && dist < 16.5) {
        const lat = (x - sample.x) * sample.rx + (z - sample.z) * sample.rz;
        // Align invisible barrier cleanly with physical Armco rails (±8.0 m) so curbs stay 100% drivable!
        const maxOuter = 8.15 - r;
        const maxInner = -8.15 + r;
        const inGap = gp._isInConnectorGap(x, z);
        const inPit = x >= 2 && x <= 58 && z >= 79 && z <= 92;
        if (lat > maxOuter && lat < maxOuter + 6.5 && !inGap) {
          x -= sample.rx * (lat - maxOuter);
          z -= sample.rz * (lat - maxOuter);
        } else if (lat < maxInner && lat > maxInner - 5.0 && !inGap && !inPit) {
          x -= sample.rx * (lat - maxInner);
          z -= sample.rz * (lat - maxInner);
        }
      }
    }
    for (const c of this.venue.colliders) {
      if (c.y0 > 2.2 || c.y1 < 0.25) continue;
      const cx = THREE.MathUtils.clamp(x, c.x0, c.x1);
      const cz = THREE.MathUtils.clamp(z, c.z0, c.z1);
      const dx = x - cx;
      const dz = z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < r) {
        if (dist > 0.0001) {
          x = cx + (dx / dist) * r;
          z = cz + (dz / dist) * r;
        } else {
          z += r;
        }
      }
    }
    // Soft bump separation from other parked vehicles
    if (this.venue.vehicles) {
      for (const other of this.venue.vehicles) {
        if (other === v) continue;
        const minD = r + other.spec.radius;
        const dx = x - other.x;
        const dz = z - other.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minD && dist > 0.0001) {
          x = other.x + (dx / dist) * minD;
          z = other.z + (dz / dist) * minD;
        }
      }
    }
    return { x, z };
  }

  _updateDriving(dt) {
    const v = this.activeVehicle;
    const sp = v.spec;
    const gpRef = this.venue?.grandPrix;
    // Handle F1 5-light race start countdown hold
    if (this._countdownTimer > 0) {
      this._countdownTimer = Math.max(0, this._countdownTimer - dt);
      const lit = Math.min(5, Math.floor((3.2 - this._countdownTimer) / 0.56) + 1);
      if (lit > this._countdownStep && this._countdownTimer > 0.15) {
        this._countdownStep = lit;
        gpRef?.setGantryCountdown(lit, false);
        this.audio.playCountdownBeep(false);
        this._emit(true);
      }
      if (this._countdownTimer === 0) {
        this._goGreenTimer = 1.6;
        gpRef?.setGantryCountdown(5, true);
        this.audio.playCountdownBeep(true);
        this.audio.playCrowdCheer();
        this._showToast('GO! GO! GO! Push flat out around the circuit!');
        this._emit(true);
      }
      v.speed = 0;
      this.audio.updateEngine(0.18, this.keys.w || this.driveInput.throttle > 0.1);
      return;
    }
    if (this._goGreenTimer > 0) {
      this._goGreenTimer = Math.max(0, this._goGreenTimer - dt);
      if (this._goGreenTimer === 0) gpRef?.setGantryCountdown(0, false);
    }

    const throttle = Math.max(this.driveInput.throttle || 0, this.keys.w ? 1 : 0);
    const brake = Math.max(this.driveInput.brake || 0, this.keys.s ? 1 : 0);
    const steerSens = THREE.MathUtils.clamp(Number(this.settings.steerSens) || 1.0, 0.5, 1.8);
    const rawSteer =
      ((this.keys.a ? 1 : 0) - (this.keys.d ? 1 : 0) + (this.driveInput.steer || 0)) * steerSens;
    const steerTarget = THREE.MathUtils.clamp(rawSteer, -1, 1);
    const handbrake = Boolean(this.driveInput.handbrake || this.keys.space);

    v.steer = THREE.MathUtils.damp(v.steer, steerTarget, 10, dt);

    // Unlimited Vehicle Speed Booster (Shift key or Boost button — zero cooldown!) + track pad turbo
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    const boostActive = Boolean(this.manualBoostHeld || this.keys.shift || this.boostTimer > 0);
    const boostMult = boostActive ? 1.55 : 1.0;

    // Longitudinal acceleration, braking, reverse & realistic low coasting drag
    const targetTop = sp.maxSpeed * boostMult;
    if (handbrake) {
      const drop = sp.brakeDecel * 1.15 * dt;
      if (Math.abs(v.speed) <= drop) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * drop;
    } else if (throttle > 0.05 && brake < 0.05) {
      if (v.speed < 0) v.speed += sp.brakeDecel * dt;
      else if (v.speed < targetTop) v.speed = Math.min(targetTop, v.speed + sp.accel * boostMult * throttle * dt);
      else v.speed = THREE.MathUtils.damp(v.speed, targetTop, 1.8, dt); // Smooth bleed after boost ends!
    } else if (brake > 0.05 && throttle < 0.05) {
      if (v.speed > 0.4) v.speed -= sp.brakeDecel * brake * dt;
      else v.speed -= sp.accel * 0.52 * brake * dt;
    } else if (boostActive) {
      // Holding Boost / Shift accelerates directly even without touching gas!
      v.speed = Math.min(targetTop, v.speed + sp.accel * 1.35 * dt);
    } else {
      // Natural free-rolling coast instead of heavy mud drag
      v.speed *= Math.exp(-0.55 * dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }
    if (v.speed < -sp.reverseSpeed) v.speed = -sp.reverseSpeed;

    // Steering angular velocity scales smoothly with vehicle speed (tighter drift on handbrake)
    const speedFactor = THREE.MathUtils.clamp(Math.abs(v.speed) / 4.2, 0, 1);
    const dirSign = v.speed >= -0.05 ? 1 : -1;
    const driftBoost = handbrake && Math.abs(v.speed) > 3 ? 1.48 : 1.0;
    const yawRate = v.steer * sp.turnRate * speedFactor * dirSign * driftBoost;
    v.yaw += yawRate * dt;

    const prevX = v.x;
    const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
    const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
    const safe = this._resolveVehicleCollisions(nx, nz, v);
    const pushDist = Math.hypot(safe.x - nx, safe.z - nz);
    if (pushDist > 0.16) {
      // Gentle tangential friction along rails instead of slamming speed down 14% per frame!
      v.speed *= Math.max(0.92, 1 - 0.65 * dt);
    }
    v.x = safe.x;
    v.z = safe.z;
    const slopeSample = this.interCityTransit
      ? this.interCityTransit.getBridgeSlopeSample(v.x, v.z, v.yaw, 1.9)
      : { y0: this.venue.getGroundHeightAt(v.x, v.z, 0), pitch: 0 };
    const roadY = Math.max(slopeSample.y0, this.venue.getGroundHeightAt(v.x, v.z, 0));
    const slopePitch = slopeSample.pitch || 0;
    const prevSlope = v.slopePitch ?? 0;
    v.slopePitch = slopePitch;

    // Subtle purely-vertical suspension bounce (never alters horizontal speed on bridges!)
    const slopeDelta = THREE.MathUtils.clamp(slopePitch - prevSlope, -0.06, 0.06);
    const clampedSpd = Math.min(Math.abs(v.speed), sp.maxSpeed);
    v.suspVel = ((v.suspVel || 0) + slopeDelta * clampedSpd * 0.28 - (v.suspY || 0) * 32) * Math.exp(-9.5 * dt);
    v.suspY = THREE.MathUtils.clamp((v.suspY || 0) + v.suspVel * dt, -0.075, 0.075);

    v.group.position.set(v.x, roadY + v.suspY, v.z);
    v.group.rotation.y = v.yaw;

    // Full ramp slope pitch + throttle squat / brake dive + scooter lean into corners!
    const dynPitch = throttle > 0.1 && v.speed < sp.maxSpeed - 1 ? -0.032 : brake > 0.1 && v.speed > 1 ? 0.048 : 0;
    const pitchTarget = slopePitch + dynPitch;
    const rollTarget =
      sp.kind === 'scooter'
        ? -v.steer * speedFactor * 0.22
        : -v.steer * speedFactor * 0.052;
    v.chassis.rotation.x = THREE.MathUtils.damp(v.chassis.rotation.x, pitchTarget, 9, dt);
    v.chassis.rotation.z = THREE.MathUtils.damp(v.chassis.rotation.z, rollTarget, 8, dt);

    // Brake taillights crisp daylight highlight (no bloom/emissive glow!)
    if (v.tailMat) {
      v.tailMat.color.setHex(brake > 0.1 || handbrake ? 0xff2b2b : 0xa6161c);
    }

    // Mechanical front wheel steer, steering wheel turn & wheel spin
    for (const fg of v.frontSteers) {
      fg.rotation.y = v.steer * 0.42;
    }
    if (v.steeringWheel) {
      v.steeringWheel.rotation.z = -v.steer * 1.15;
    }
    for (const w of v.wheels) {
      const spinDir = w.flip ? -1 : 1;
      w.spinGroup.rotation.x += (v.speed / w.radius) * dt * spinDir;
    }
    if (v.kickstand) {
      v.kickstand.rotation.x = THREE.MathUtils.damp(v.kickstand.rotation.x, 1.35, 10, dt);
    }

    // Position Jeetu cleanly seated in driver cockpit / scooter saddle
    const s = sp.seatPos;
    const sinY = Math.sin(v.yaw);
    const cosY = Math.cos(v.yaw);
    this.player.x = v.x + s.x * cosY + s.z * sinY;
    this.player.z = v.z - s.x * sinY + s.z * cosY;
    this.player.y = roadY + s.y;
    this.player.yaw = v.yaw;
    this.player.speed = Math.abs(v.speed);

    // Grand Prix Circuit gameplay: Drift FX, Crowd Cheer, Boost Pads, Stars, Checkpoints, Splits & Ghost Car
    const gp = this.venue?.grandPrix;
    if (gp) {
      // Tire skid marks + daylight smoke puffs during hard drifts / braking turns
      const isDrifting = Math.abs(v.speed) > 7.5 && (handbrake || Math.abs(v.steer) > 0.72);
      if (isDrifting) {
        this._skidTimer -= dt;
        if (this._skidTimer <= 0) {
          this._skidTimer = 0.055;
          const rx = cosY * 0.85;
          const rz = -sinY * 0.85;
          const bx = v.x - sinY * 1.3;
          const bz = v.z - cosY * 1.3;
          gp.addSkidMark(bx - rx, bz - rz, v.yaw);
          gp.addSkidMark(bx + rx, bz + rz, v.yaw);
          gp.spawnDriftSmoke(bx - rx, bz - rz);
          gp.spawnDriftSmoke(bx + rx, bz + rz);
        }
      }

      // Grandstand crowd cheer when blasting past the main straight
      if (this._cheerCooldown > 0) this._cheerCooldown = Math.max(0, this._cheerCooldown - dt);
      if (this._cheerCooldown === 0 && v.x > -18 && v.x < 18 && v.z > 88 && v.z < 104 && Math.abs(v.speed) > 10) {
        this.audio.playCrowdCheer();
        this._cheerCooldown = 12.0;
      }

      // Boost pads — STRICTLY ignore when driving elevated on an overpass bridge (fixes bridge speeding bug!)
      let onPad = '';
      if (roadY < 0.65) {
        for (const bp of gp.boostPads) {
          const dx = v.x - bp.x;
          const dz = v.z - bp.z;
          if (dx * dx + dz * dz < 14.0) {
            onPad = bp.id;
            if (this._lastBoostPadId !== bp.id) {
              this.boostTimer = 1.85;
              v.speed = Math.max(v.speed, sp.maxSpeed * 1.25);
              this.audio.playBoost();
              this._showToast('TURBO BOOST!');
            }
            break;
          }
        }
      }
      this._lastBoostPadId = onPad;

      // Collectible Trophy Stars
      for (const st of gp.stars) {
        if (st.collected) continue;
        const dx = v.x - st.x;
        const dz = v.z - st.z;
        if (dx * dx + dz * dz < 11.5) {
          st.collected = true;
          st.group.visible = false;
          this.trackStars.add(st.id);
          this.audio.playStarCollect();
          this._showToast(`Trophy Star collected! (${this.trackStars.size}/8)`);
          this._checkGrandPrixUnlock();
          this._persistSave();
          this._emit(true);
        }
      }

      // Checkpoints, Sector Splits, Ghost Recording & Replay
      if (this.lapRunning) {
        this.currentLapMs = performance.now() - this.lapStartMs;
        this._ghostSampleTimer += dt;
        if (this._ghostSampleTimer >= 0.16 && this._curGhost.length < 480) {
          this._ghostSampleTimer = 0;
          this._curGhost.push({ t: this.currentLapMs, x: v.x, z: v.z, yaw: v.yaw });
        }
        // Replay saved personal-best ghost car smoothly
        if (this._bestGhost && this._bestGhost.length > 2) {
          const gt = this.currentLapMs;
          let idx = Math.min(this._bestGhost.length - 2, Math.floor(gt / 160));
          while (idx < this._bestGhost.length - 2 && this._bestGhost[idx + 1].t < gt) idx++;
          const g0 = this._bestGhost[idx];
          const g1 = this._bestGhost[idx + 1];
          const span = Math.max(1, g1.t - g0.t);
          const a = THREE.MathUtils.clamp((gt - g0.t) / span, 0, 1);
          gp.updateGhostPose({
            x: g0.x + (g1.x - g0.x) * a,
            z: g0.z + (g1.z - g0.z) * a,
            yaw: g0.yaw + (g1.yaw - g0.yaw) * a,
          });
        } else {
          gp.updateGhostPose(null);
        }

        const cp = gp.checkpoints[this.nextCheckpoint];
        if (cp) {
          const dx = v.x - cp.x;
          const dz = v.z - cp.z;
          if (dx * dx + dz * dz < 72.0) {
            const sIdx = this.nextCheckpoint;
            this._curSplits[sIdx] = this.currentLapMs;
            const prevSplit = this._bestSplits[sIdx];
            if (prevSplit !== null) {
              this.sectorDeltaMs = Math.round(this.currentLapMs - prevSplit);
              const dSec = (Math.abs(this.sectorDeltaMs) / 1000).toFixed(2);
              const sign = this.sectorDeltaMs <= 0 ? '-' : '+';
              this._showToast(`Sector ${sIdx + 1}/3 (${sign}${dSec}s)`);
            } else {
              this.sectorDeltaMs = null;
              this._showToast(`Sector ${sIdx + 1}/3 cleared!`);
            }
            this.nextCheckpoint += 1;
            this._emit(true);
          }
        }
      } else {
        gp.updateGhostPose(null);
      }

      // Detect Start/Finish gantry crossing at x = 0, z in [88..104] heading +X
      if (prevX < 0 && v.x >= 0 && v.z >= 88 && v.z <= 104 && v.speed > 1.0) {
        if (!this.lapRunning) {
          this.lapRunning = true;
          this.lapStartMs = performance.now();
          this.currentLapMs = 0;
          this.nextCheckpoint = 0;
          this._curGhost = [{ t: 0, x: v.x, z: v.z, yaw: v.yaw }];
          this._curSplits = [null, null, null];
          this.sectorDeltaMs = null;
          this._ghostSampleTimer = 0;
          this._showToast('Timed Lap Started! Hit all 3 Sector Gates.');
          this._emit(true);
        } else if (this.nextCheckpoint >= 3) {
          const finished = performance.now() - this.lapStartMs;
          const prevBest = this.bestLapMs;
          if (prevBest === null || finished < prevBest) {
            this.bestLapMs = Math.round(finished);
            this._bestGhost = this._curGhost.slice();
            this._bestSplits = this._curSplits.slice();
          }
          this.lapStartMs = performance.now();
          this.currentLapMs = 0;
          this.nextCheckpoint = 0;
          this._curGhost = [{ t: 0, x: v.x, z: v.z, yaw: v.yaw }];
          this._curSplits = [null, null, null];
          this.sectorDeltaMs = null;
          this._ghostSampleTimer = 0;
          this.audio.playLapFanfare();
          const sec = (finished / 1000).toFixed(2);
          const medal = finished <= 42000 ? 'GOLD' : finished <= 52000 ? 'SILVER' : finished <= 66000 ? 'BRONZE' : 'FINISHED';
          this._showToast(`Lap Complete: ${sec}s (${medal})! Ghost updated.`);
          this._checkGrandPrixUnlock();
          this._persistSave();
          this._emit(true);
        }
      }
    }

    // Audio engine pitch & filter response
    this.audio.updateEngine(Math.abs(v.speed) / sp.maxSpeed, throttle > 0.1 || boostActive);

    // Zone updates while cruising town
    const nextZone = this.venue.getZoneAt(this.player.x, 0.2, this.player.z);
    if (nextZone !== this.zoneId) {
      this.zoneId = nextZone;
      this.audio.setZone(nextZone);
      this._syncLightingForZone(nextZone, false);
    }
    this.nearby = null;
  }

  _checkGrandPrixUnlock() {
    if (this.trackQuestComplete) return;
    if (this.trackStars.size >= 8 && this.bestLapMs !== null) {
      this.trackQuestComplete = true;
      this.trackLiveryOn = true;
      this.wardrobe = { ...this.wardrobe, hat: 'tiara' };
      this._applyWardrobe();
      if (this.venue) this.venue.gpConfetti = true;
      this._syncRacingProps();
      this.audio.playLapFanfare();
      this._showToast('GRAND PRIX CHAMPION! Trophy, Gold Track Livery & Crown Unlocked!');
    }
  }

  _updateMovement(dt) {
    if (this.activeVehicle) {
      this._updateDriving(dt);
      return;
    }
    // Keep parked scooter kickstands dropped down cleanly
    if (this.venue.vehicles) {
      for (const v of this.venue.vehicles) {
        if (v.kickstand) {
          v.kickstand.rotation.x = THREE.MathUtils.damp(v.kickstand.rotation.x, 0, 10, dt);
        }
        if (v.tailMat) v.tailMat.color.setHex(0xa6161c);
      }
    }
    let ix = this.joy.x;
    let iz = -this.joy.y;
    if (this.keys.a) ix -= 1;
    if (this.keys.d) ix += 1;
    if (this.keys.w) iz -= 1;
    if (this.keys.s) iz += 1;

    const len = Math.hypot(ix, iz);
    if (len > 0.05 && (this.activeBenchView || this.carouselRide || this.activePostcard)) {
      this.activeBenchView = null;
      this.carouselRide = false;
      this.activePostcard = null;
      this.seatLookYaw = 0;
      this.seatLookPitch = 0;
      this._emit(true);
    }
    // 2× faster normal walking speed (6.4 m/s) + crisp Sprint (11.0 m/s on Shift or HUD Sprint button!)
    const sprinting = Boolean(this.keys.shift || this.sprintHeld);
    const maxSpeed = sprinting ? 11.0 : 6.4;
    if (len > 0.01) {
      ix /= Math.max(1, len);
      iz /= Math.max(1, len);
      const movingForward = iz < -0.15;
      const inFps = Boolean(this.equippedWeaponId && !this.activeVehicle && !this.photoMode);
      const recentlyDragged = performance.now() - this._lastDragAt < 850;
      let moveYaw = this.camYaw;
      if (movingForward && !inFps && !this._dragging && !recentlyDragged) {
        const behindYaw = this.player.yaw + Math.PI;
        let yawDiff = behindYaw - this.camYaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        // When moving forward with a misoriented camera, walk along Jeetu's facing while smoothly swinging camera behind him
        if (Math.abs(ix) < 0.25 && Math.abs(yawDiff) > 0.12) {
          moveYaw = behindYaw;
        }
        if (Math.abs(yawDiff) > 0.012) {
          this.camYaw += yawDiff * Math.min(1, dt * 4.8);
        }
        // Gently ease extreme sky/overhead tilts back toward a comfortable traveling horizon showing Jeetu and what he sees
        if (this.camPitch < 0.04 || this.camPitch > 0.56) {
          this.camPitch = THREE.MathUtils.damp(this.camPitch, 0.22, 3.2, dt);
        }
      }
      const sinY = Math.sin(moveYaw);
      const cosY = Math.cos(moveYaw);
      const wx = ix * cosY + iz * sinY;
      const wz = -ix * sinY + iz * cosY;

      const nx = this.player.x + wx * maxSpeed * dt;
      const nz = this.player.z + wz * maxSpeed * dt;
      const safe = this._resolveCollisions(nx, nz, this.player.y);

      // Keep locked prep room sealed until silver key found
      let finalZ = safe.z;
      if (!this.flags.hasSilverKey && this.player.y >= 3.5 && this.player.y < 7.5 && safe.x >= 17.3 && safe.x <= 20.7 && this.player.z >= -12.0 && safe.z < -11.45) {
        finalZ = -11.45;
      }
      this.player.x = safe.x;
      this.player.z = finalZ;
      const treeWalkY = this.worldMode === 'village'
        ? this.worldTree?.getWalkableHeight(this.player.x, this.player.z, this.player.y)
        : null;
      this.player.y = THREE.MathUtils.damp(
        this.player.y,
        this.worldMode === 'planet_roam'
          ? (Math.hypot(this.player.x, this.player.z + 27.5) < 6.5 ? 0.36 : 0)
          : treeWalkY !== null && treeWalkY !== undefined
          ? treeWalkY
          : this.player.x > 132.2 && this.player.x < 141.5 && Math.abs(this.player.z) < 28
          ? 0.95
          : this.venue.getGroundHeightAt(this.player.x, this.player.z, this.player.y),
        12,
        dt
      );
      const targetYaw = Math.atan2(wx, wz);
      let dYaw = targetYaw - this.player.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      this.player.yaw += dYaw * Math.min(1, dt * 10);
      this.player.speed = THREE.MathUtils.damp(this.player.speed, maxSpeed, 10, dt);

      if (this.worldMode === 'village') {
        // Auto-open unlocked interior doors as Jeetu approaches
        if (Math.hypot(this.player.x - -14.0, this.player.z - 8.0) < 3.4) this.venue.setDoorOpen('door_kitchen', true, -1.45);
        if (Math.hypot(this.player.x - -11.0, this.player.z - -2.0) < 3.4 && (this.flags.kitchenContradictionSolved || this.chapterId !== 'prologue')) {
          this.venue.setDoorOpen('door_corridor', true, -1.45);
        }
        if (Math.hypot(this.player.x - -12.0, this.player.z - -16.0) < 3.4) this.venue.setDoorOpen('door_garden', true, -1.45);
      }

      this._stepTimer += dt * (sprinting ? 1.75 : 1.25);
      if (this._stepTimer > 0.36) {
        this._stepTimer = 0;
        this.audio.playFootstep(this.worldMode === 'planet_roam' ? 'grass' : (ZONES[this.zoneId]?.surface || 'stone'));
      }
    } else {
      this.player.speed = THREE.MathUtils.damp(this.player.speed, 0, 10, dt);
    }

    if (this.worldMode === 'village') {
      const nextZone = this.venue.getZoneAt(this.player.x, this.player.y, this.player.z);
      if (nextZone !== this.zoneId) {
        this.zoneId = nextZone;
        this.audio.setZone(nextZone);
        this._syncLightingForZone(nextZone, false);
        if (nextZone === 'rooftop' && !this.flags.finaleComplete) {
          this.audio.startRooftopMusic();
        }
        this._persistSave();
        this._emit(true);
      }
    }

    this.nearby = this._findNearbyInteractable();
  }

  _updateFinaleChoreography(dt, t) {
    if (this._finalePhase === 'hug') {
      this._finaleTimer += dt;
      // Align Jeetu & Jaiuu close face-to-face without intersecting
      this.player.z = THREE.MathUtils.damp(this.player.z, 0.02, 5, dt);
      this.jaiuuRig.root.position.z = THREE.MathUtils.damp(this.jaiuuRig.root.position.z, -0.44, 5, dt);
      this.jeetuRig.animate(t, 0, true, true);
      this.jaiuuRig.animate(t, false, true);
      if (this._finaleTimer > 3.2) {
        this._finalePhase = 'reveal';
        this._finaleTimer = 0;
      }
    } else if (this._finalePhase === 'reveal') {
      this._finaleTimer += dt;
      this.player.z = THREE.MathUtils.damp(this.player.z, 0.38, 4, dt);
      this.jaiuuRig.root.position.z = THREE.MathUtils.damp(this.jaiuuRig.root.position.z, -1.05, 4, dt);
      this.jaiuuRig.root.position.x = THREE.MathUtils.damp(this.jaiuuRig.root.position.x, 1.15, 4, dt);
      // Hidden friends step out warmly around the celebration table
      this.friends.forEach((f) => {
        f.curX = THREE.MathUtils.damp(f.curX, f.revealX, 3.0, dt);
        f.curZ = THREE.MathUtils.damp(f.curZ, f.revealZ, 3.0, dt);
        f.rig.root.position.set(f.curX, 9.8, f.curZ);
        f.rig.root.rotation.y = Math.atan2(-f.curX, -2.0 - f.curZ);
        f.rig.animate(t, false, true, false);
      });
      if (this._finaleTimer > 2.6) {
        this._finalePhase = 'candles';
        this.state = M_STATES.FINALE_CANDLES;
        this._emit(true);
      }
    }
  }

  _updateCamera(dt, t) {
    // Elevated three-quarter exterior showcase camera orbiting the Floating Realm of Asgard
    if (this.worldMode === 'planet_roam') {
      // Optional skippable 7-shot cinematic arrival tour
      if (this.asgardIntroActive && this.railwaySpace?.asgardRealm?.sampleCinematicShot) {
        if (this._dragging) {
          this.skipAsgardCinematic();
        } else {
          this.asgardIntroProgress = Math.min(1, this.asgardIntroProgress + dt / 24.0);
          const shot = this.railwaySpace.asgardRealm.sampleCinematicShot(this.asgardIntroProgress);
          if (shot.label !== this.asgardIntroShotLabel) {
            this.asgardIntroShotLabel = shot.label;
            this._emit(true);
          }
          this.camera.position.lerp(shot.pos, Math.min(1, dt * 4.5));
          this.camera.lookAt(shot.look);
          if (this.asgardIntroProgress >= 1) {
            this.skipAsgardCinematic();
          }
          return;
        }
      }
      if (this._asgardTransition) {
        this.camYaw = THREE.MathUtils.damp(this.camYaw, this._asgardYawGoal, 3.8, dt);
        this.camPitch = THREE.MathUtils.damp(this.camPitch, this._asgardPitchGoal, 3.8, dt);
        this.asgardDist = THREE.MathUtils.damp(this.asgardDist, this._asgardDistGoal, 3.8, dt);
        this.asgardTarget.x = THREE.MathUtils.damp(this.asgardTarget.x, this._asgardTargetGoal.x, 3.8, dt);
        this.asgardTarget.y = THREE.MathUtils.damp(this.asgardTarget.y, this._asgardTargetGoal.y, 3.8, dt);
        this.asgardTarget.z = THREE.MathUtils.damp(this.asgardTarget.z, this._asgardTargetGoal.z, 3.8, dt);
        if (
          Math.abs(this.camYaw - this._asgardYawGoal) < 0.004 &&
          Math.abs(this.camPitch - this._asgardPitchGoal) < 0.004 &&
          Math.abs(this.asgardDist - this._asgardDistGoal) < 2.0
        ) {
          this._asgardTransition = false;
        }
      } else if (!this._dragging && performance.now() - this._lastDragAt > 2400) {
        // Gentle majestic slow drift around the continent when untouched
        this.camYaw += dt * 0.018;
      }
      const cosP = Math.cos(this.camPitch);
      _camDesired.set(
        this.asgardTarget.x + Math.sin(this.camYaw) * cosP * this.asgardDist,
        this.asgardTarget.y + Math.sin(this.camPitch) * this.asgardDist,
        this.asgardTarget.z + Math.cos(this.camYaw) * cosP * this.asgardDist
      );
      this.camera.position.lerp(_camDesired, Math.min(1, dt * 6.5));
      this.camera.lookAt(this.asgardTarget);
      return;
    }
    if (this.worldMode === 'rail_depart' || this.worldMode === 'space_ascent' || this.worldMode === 'space_cruise' || this.worldMode === 'planet_landing') {
      const tr = this.railwaySpace.expressGroup;
      const wp = typeof this.railwaySpace.getLeadPosition === 'function' ? this.railwaySpace.getLeadPosition() : tr.position;
      if (this.worldMode === 'space_cruise' && typeof this.railwaySpace.sampleSpaceFlight === 'function') {
        const p = this.rideProgress;
        const { tan } = this.railwaySpace.sampleSpaceFlight(p);
        const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
        const sunPos = this.railwaySpace.sunPos || new THREE.Vector3(0, 0, -210);
        const vishnuPos = this.railwaySpace.vishnuWorldPos || new THREE.Vector3(0, 66, -600);
        const emPos = this.railwaySpace._emeraldEntryPos || new THREE.Vector3(-268, -14, -158);
        const smooth = (a, b, x) => {
          const u = THREE.MathUtils.clamp((x - a) / Math.max(0.0001, b - a), 0, 1);
          return u * u * (3 - 2 * u);
        };
        if (this.rideCam === 'dome') {
          _camDesired.copy(wp).addScaledVector(tan, -2.5);
          _camDesired.y += 3.6;
          if (p >= 0.28 && p <= 0.80) {
            const lookBlend = smooth(0.28, 0.42, p) * (1 - smooth(0.74, 0.84, p));
            _camLook.copy(wp).addScaledVector(tan, 36).lerp(vishnuPos, lookBlend * 0.72);
          } else {
            _camLook.copy(wp).addScaledVector(tan, 36);
            _camLook.y += 2.2;
          }
        } else if (this.rideCam === 'front') {
          _camDesired.copy(wp).addScaledVector(tan, 24).addScaledVector(right, 8);
          _camDesired.y += 3.4;
          _camLook.copy(wp);
          _camLook.y += 1.6;
        } else {
          // 4-Act Cosmic Director Camera:
          // 1) 0.00..0.24 Approach until blazing Sun fills almost entire screen & train looks tiny
          // 2) 0.24..0.34 Smooth zoom-out revealing colossal Lord Vishnu behind the Sun
          // 3) 0.34..0.78 STEADY wide hold (does NOT chase train!) while train completes FULL 360° loop around Sun
          // 4) 0.78..1.00 Smooth re-zoom into train gliding straight toward emerging Emerald Planet
          const chasePos = wp.clone().addScaledVector(tan, -24).addScaledVector(right, 4.5);
          chasePos.y += 4.2;
          const chaseLook = wp.clone().lerp(sunPos, 0.65);

          const wideHoldPos = new THREE.Vector3(0 + Math.sin(t * 0.22) * 1.5, 34 + Math.cos(t * 0.2) * 1.2, 332);
          const wideHoldLook = new THREE.Vector3(0, 56, -280);

          const exitChasePos = wp.clone().addScaledVector(tan, -28).addScaledVector(right, 5.5);
          exitChasePos.y += 5.0;
          const exitChaseLook = wp.clone().lerp(emPos, 0.78);

          if (p < 0.24) {
            _camDesired.copy(chasePos);
            _camLook.copy(chaseLook);
          } else if (p < 0.34) {
            const pull = smooth(0.24, 0.34, p);
            _camDesired.copy(chasePos).lerp(wideHoldPos, pull);
            _camLook.copy(chaseLook).lerp(wideHoldLook, pull);
          } else if (p < 0.78) {
            _camDesired.copy(wideHoldPos);
            _camLook.copy(wideHoldLook);
          } else {
            const reZoom = smooth(0.78, 0.90, p);
            _camDesired.copy(wideHoldPos).lerp(exitChasePos, reZoom);
            _camLook.copy(wideHoldLook).lerp(exitChaseLook, reZoom);
          }
        }
      } else if (this.worldMode === 'planet_landing' && this.railwaySpace.landingCurve) {
        // Sweeping cosmic reveal pulling back smoothly to unveil the colossal floating continent of Asgard!
        const ease = 1 - Math.pow(1 - this.rideProgress, 2.2);
        const startPos = new THREE.Vector3(wp.x + 48, wp.y + 18, wp.z + 64);
        const endPreset = ASGARD_CAMERA_PRESETS.overview;
        const cosP = Math.cos(endPreset.pitch);
        const endPos = new THREE.Vector3(
          endPreset.target.x + Math.sin(endPreset.yaw) * cosP * endPreset.dist,
          endPreset.target.y + Math.sin(endPreset.pitch) * endPreset.dist,
          endPreset.target.z + Math.cos(endPreset.yaw) * cosP * endPreset.dist
        );
        _camDesired.copy(startPos).lerp(endPos, ease);
        _camLook.copy(wp).lerp(endPreset.target, ease);
      } else if (this.rideCam === 'dome') {
        _camDesired.set(wp.x + 0.0, wp.y + 3.05, wp.z + 10.6);
        _camLook.set(wp.x, wp.y + 2.8, wp.z - 28);
      } else if (this.rideCam === 'front') {
        _camDesired.set(wp.x + 4.8, wp.y + 3.6, wp.z - 19.5);
        _camLook.set(wp.x, wp.y + 2.5, wp.z + 2);
      } else {
        const sway = Math.sin(t * 0.6) * 2.2;
        _camDesired.set(wp.x + 11.5 + sway, wp.y + 6.8, wp.z + 22.0);
        _camLook.set(wp.x, wp.y + 2.6, wp.z - 2.0);
      }
      this.camera.position.lerp(_camDesired, Math.min(1, dt * 4.2));
      this.camera.lookAt(_camLook);
      return;
    }
    if (this.tramRide.active && this.interCityTransit) {
      const tp = this.interCityTransit.tramPos;
      const yaw = this.interCityTransit.tramYaw;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      if (this.tramRide.camMode === 'window') {
        _camDesired.set(tp.x + rx * 2.2, tp.y + 2.3, tp.z + rz * 2.2);
        _camLook.set(tp.x + fx * 18 + rx * 6, tp.y + 2.1, tp.z + fz * 18 + rz * 6);
      } else if (this.tramRide.camMode === 'front') {
        _camDesired.set(tp.x + fx * 11.5, tp.y + 3.4, tp.z + fz * 11.5);
        _camLook.set(tp.x, tp.y + 1.8, tp.z);
      } else {
        _camDesired.set(tp.x - fx * 12.5 + rx * 4.5, tp.y + 6.2, tp.z - fz * 12.5 + rz * 4.5);
        _camLook.set(tp.x + fx * 4.0, tp.y + 2.0, tp.z + fz * 4.0);
      }
      const tramGroundAtCam = this.venue.getGroundHeightAt(_camDesired.x, _camDesired.z, tp.y);
      _camDesired.y = Math.max(_camDesired.y, tramGroundAtCam + 1.0);
      this.camera.position.lerp(_camDesired, Math.min(1, dt * 5.0));
      this.camera.lookAt(_camLook);
      return;
    }
    if (this.state === M_STATES.TITLE) {
      const sway = this.settings.reducedMotion ? 0 : Math.sin(t * 0.22) * 3.5;
      _camDesired.set(4.5 + sway, 3.8, 37.8);
      _camLook.set(0, 3.2, 17.5);
    } else if (this.state === M_STATES.PHOTO_BOOTH) {
      _camDesired.set(15.8, 1.55, -26.5);
      _camLook.set(19.6, 1.05, -29.0);
    } else if (this.state === M_STATES.INSPECT && this.activeClue) {
      const c = this.activeClue;
      const off = c.camOffset || { x: 1.5, y: 1.4, z: 1.8 };
      _camDesired.set(c.x + off.x, c.y + off.y, c.z + off.z);
      _camLook.set(c.x, c.y + 0.12, c.z);
    } else if (this.state === M_STATES.FINALE_CUTSCENE || this.state === M_STATES.FINALE_CANDLES || this.state === M_STATES.FINALE_SLICE || this.state === M_STATES.FINALE_CARD) {
      if (this._finalePhase === 'hug') {
        _camDesired.set(2.4, 10.95, 1.15);
        _camLook.set(0, 10.55, -0.22);
      } else {
        _camDesired.set(3.9, 11.9, 4.4);
        _camLook.set(0, 10.5, -1.8);
      }
    } else if (this.carouselRide) {
      const a = t * 0.42 * this.carouselSpeed;
      _camDesired.set(-4.0 + Math.cos(a) * 11.2, 3.2, 66.5 + Math.sin(a) * 11.2);
      const bx = -4.0 - _camDesired.x;
      const by = 2.35 - _camDesired.y;
      const bz = 66.5 - _camDesired.z;
      const baseYaw = Math.atan2(bx, bz);
      const basePitch = Math.atan2(by, Math.max(0.001, Math.hypot(bx, bz)));
      const yaw = baseYaw + this.seatLookYaw;
      const pitch = THREE.MathUtils.clamp(basePitch - this.seatLookPitch, -1.48, 1.48);
      const cosP = Math.cos(pitch);
      _camLook.set(
        _camDesired.x + Math.sin(yaw) * cosP * 18,
        _camDesired.y + Math.sin(pitch) * 18,
        _camDesired.z + Math.cos(yaw) * cosP * 18
      );
    } else if (this.activePostcard) {
      const vp = this.activePostcard;
      _camDesired.set(vp.pos.x, vp.pos.y, vp.pos.z);
      _camLook.set(vp.look.x, vp.look.y, vp.look.z);
    } else if (this.activeBenchView) {
      const b = this.activeBenchView;
      _camDesired.set(b.x + b.camOff.x, b.camOff.y, b.z + b.camOff.z);
      const bx = b.look.x - _camDesired.x;
      const by = b.look.y - _camDesired.y;
      const bz = b.look.z - _camDesired.z;
      const baseYaw = Math.atan2(bx, bz);
      const basePitch = Math.atan2(by, Math.max(0.001, Math.hypot(bx, bz)));
      const yaw = baseYaw + this.seatLookYaw;
      const pitch = THREE.MathUtils.clamp(basePitch - this.seatLookPitch, -1.48, 1.48);
      const cosP = Math.cos(pitch);
      _camLook.set(
        _camDesired.x + Math.sin(yaw) * cosP * 18,
        _camDesired.y + Math.sin(pitch) * 18,
        _camDesired.z + Math.cos(yaw) * cosP * 18
      );
    } else if (this.activeVehicle) {
      const v = this.activeVehicle;
      const isCar = v.spec.kind === 'supercar';
      const recentlyDragged = performance.now() - this._lastDragAt < 800;
      if (!this._dragging && !recentlyDragged && Math.abs(v.speed) > 0.45) {
        while (this.vehLookYaw > Math.PI) this.vehLookYaw -= Math.PI * 2;
        while (this.vehLookYaw < -Math.PI) this.vehLookYaw += Math.PI * 2;
        this.vehLookYaw = THREE.MathUtils.damp(this.vehLookYaw, 0, 2.8, dt);
        this.vehLookPitch = THREE.MathUtils.damp(this.vehLookPitch, 0, 2.8, dt);
      }
      const sinY = Math.sin(v.yaw);
      const cosY = Math.cos(v.yaw);
      const roadY = this.venue.getGroundHeightAt(v.x, v.z, 0);
      const slopePitch = v.slopePitch || 0;
      const aheadDist = 11.5;
      const aheadY = this.venue.getGroundHeightAt(v.x + sinY * aheadDist, v.z + cosY * aheadDist, roadY);

      if (this.vehicleCamMode === 'cockpit') {
        const s = v.spec.seatPos;
        const eyeY = roadY + (isCar ? 1.08 : 1.58);
        _camDesired.set(
          v.x + s.x * cosY + (s.z - 0.14) * sinY,
          eyeY,
          v.z - s.x * sinY + (s.z - 0.14) * cosY
        );
        const lookYBase = THREE.MathUtils.lerp(roadY, aheadY, 0.72) + (isCar ? 0.94 : 1.32) - Math.sin(slopePitch) * 1.4;
        const basePitch = Math.atan2(lookYBase - eyeY, 14);
        const lookYaw = v.yaw + this.vehLookYaw;
        const lookPitch = THREE.MathUtils.clamp(basePitch - this.vehLookPitch, -1.48, 1.48);
        const cosP = Math.cos(lookPitch);
        _camLook.set(
          _camDesired.x + Math.sin(lookYaw) * cosP * 14,
          _camDesired.y + Math.sin(lookPitch) * 14,
          _camDesired.z + Math.cos(lookYaw) * cosP * 14
        );
      } else {
        const chaseDist = isCar ? 5.9 : 4.0;
        const crestLift = Math.abs(slopePitch) * 3.8;
        const orbitYaw = v.yaw + this.vehLookYaw;
        const oSin = Math.sin(orbitYaw);
        const oCos = Math.cos(orbitYaw);
        const targetY = THREE.MathUtils.lerp(roadY, aheadY, 0.35) + (isCar ? 0.92 : 1.12);
        const basePitch = Math.atan2(roadY + (isCar ? 2.25 : 2.0) + crestLift - targetY, chaseDist);
        const effPitch = THREE.MathUtils.clamp(basePitch + this.vehLookPitch, -1.48, 1.48);

        if (effPitch >= -0.08) {
          const cosP = Math.cos(effPitch);
          _camDesired.set(
            v.x - oSin * cosP * chaseDist,
            targetY + Math.sin(effPitch) * chaseDist,
            v.z - oCos * cosP * chaseDist
          );
          const camGroundY = Math.max(
            this.venue.getGroundHeightAt(_camDesired.x, _camDesired.z, roadY),
            this.worldTree?.getWalkableHeight(_camDesired.x, _camDesired.z, roadY) ?? -999
          );
          _camDesired.y = Math.max(_camDesired.y, camGroundY + 0.95, roadY + (isCar ? 1.45 : 1.35));
          _camLook.set(
            v.x + oSin * 3.6,
            targetY,
            v.z + oCos * 3.6
          );
        } else {
          // Ground-hinge sky tilt around the vehicle so looking straight up never clips through the asphalt
          const skyT = THREE.MathUtils.clamp((-effPitch - 0.08) / (1.48 - 0.08), 0, 1);
          const horizD = THREE.MathUtils.lerp(chaseDist, Math.min(chaseDist, 4.2), skyT * 0.35);
          _camDesired.set(
            v.x - oSin * horizD,
            roadY + (isCar ? 1.15 : 1.25),
            v.z - oCos * horizD
          );
          const camGroundY = Math.max(
            this.venue.getGroundHeightAt(_camDesired.x, _camDesired.z, roadY),
            this.worldTree?.getWalkableHeight(_camDesired.x, _camDesired.z, roadY) ?? -999
          );
          _camDesired.y = Math.max(_camDesired.y, camGroundY + 0.72);
          const upAng = THREE.MathUtils.clamp(-effPitch, 0, 1.44);
          const cosU = Math.cos(upAng);
          const sinU = Math.sin(upAng);
          _skyTarget.set(
            _camDesired.x + oSin * cosU * 16,
            _camDesired.y + sinU * 16,
            _camDesired.z + oCos * cosU * 16
          );
          _camLook.set(v.x + oSin * 3.6, targetY, v.z + oCos * 3.6);
          _camLook.lerp(_skyTarget, THREE.MathUtils.smoothstep(skyT, 0.0, 0.65));
        }
      }
      const speedRatio = Math.min(1.55, Math.abs(v.speed) / v.spec.maxSpeed);
      const boostKick = (this.manualBoostHeld || this.keys.shift || this.boostTimer > 0) ? 4.5 : 0;
      const targetFov = 56 + speedRatio * 9.0 + boostKick;
      if (Math.abs(this.camera.fov - targetFov) > 0.08) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
    } else {
      if (Math.abs(this.camera.fov - 56) > 0.08) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 56, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      // Full 360° spherical third-person camera with wall pull-in collision AND ground-hinge sky tilt!
      const dist = this.camDist;
      const rawPitch = this.camPitch;
      _camLook.set(this.player.x, this.player.y + 1.12, this.player.z);
      if (rawPitch >= -0.22) {
        const cosP = Math.cos(rawPitch);
        _camDesired.set(
          _camLook.x + Math.sin(this.camYaw) * cosP * dist,
          _camLook.y + Math.sin(rawPitch) * dist + 0.32,
          _camLook.z + Math.cos(this.camYaw) * cosP * dist
        );
      } else {
        const skyT = THREE.MathUtils.clamp((-rawPitch - 0.22) / (1.50 - 0.22), 0, 1);
        const horizDist = THREE.MathUtils.lerp(dist * Math.cos(-0.22), Math.min(dist, 3.05), skyT * 0.48);
        const rawY = _camLook.y + Math.sin(-0.22) * dist + 0.32 - skyT * 0.55;
        _camDesired.set(
          _camLook.x + Math.sin(this.camYaw) * horizDist,
          rawY,
          _camLook.z + Math.cos(this.camYaw) * horizDist
        );
      }
      // Sample line toward camera against camera-blocking colliders
      _rayDir.subVectors(_camDesired, _camLook);
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        const sx = _camLook.x + _rayDir.x * f;
        const sy = _camLook.y + _rayDir.y * f;
        const sz = _camLook.z + _rayDir.z * f;
        const camCols = this.venue.camColliders || this.venue.colliders;
        const blocked = camCols.some(
          (c) => sx >= c.x0 && sx <= c.x1 && sz >= c.z0 && sz <= c.z1 && sy >= c.y0 && sy <= c.y1
        );
        if (blocked) {
          const safeF = Math.max(0.28, (i - 1) / steps);
          _camDesired.copy(_camLook).addScaledVector(_rayDir, safeF);
          break;
        }
      }
      // Keep walking camera safely above any road, bridge ramp, or Yggdrasil sky-bridge deck
      const camSurfaceY = Math.max(
        this.venue.getGroundHeightAt(_camDesired.x, _camDesired.z, this.player.y),
        this.worldTree?.getWalkableHeight(_camDesired.x, _camDesired.z, this.player.y) ?? -999
      );
      _camDesired.y = Math.max(_camDesired.y, camSurfaceY + (rawPitch < -0.22 ? 0.58 : 0.65));

      // Pivot the look target smoothly upward toward the sky zenith so Jeetu stays framed below while viewing the full canopy!
      if (rawPitch < -0.22) {
        const skyT = THREE.MathUtils.clamp((-rawPitch - 0.22) / (1.50 - 0.22), 0, 1);
        const lookUpAng = THREE.MathUtils.clamp(-rawPitch - 0.08, 0.0, 1.44);
        const cosL = Math.cos(lookUpAng);
        const sinL = Math.sin(lookUpAng);
        const lookDist = Math.max(dist + 4.5, 9.0);
        _skyTarget.set(
          _camDesired.x - Math.sin(this.camYaw) * cosL * lookDist,
          _camDesired.y + sinL * lookDist,
          _camDesired.z - Math.cos(this.camYaw) * cosL * lookDist
        );
        _camLook.lerp(_skyTarget, THREE.MathUtils.smoothstep(skyT, 0.0, 0.62));
      }
    }

    const inFpsWeaponView = Boolean(
      this.equippedWeaponId &&
      !this.activeVehicle &&
      !this.photoMode &&
      !this.activeBenchView &&
      !this.carouselRide &&
      this.state === M_STATES.PLAYING
    );
    this.jeetuRig.root.visible = !inFpsWeaponView;

    if (inFpsWeaponView) {
      // True first-person POV from Jeetu's eyes looking OUTWARD toward targets
      const wId = this.equippedWeaponId;
      const targetFov = this.aiming
        ? wId === 'bolt_rifle'
          ? 26
          : wId === 'lever_rifle' || wId === 'target_revolver'
          ? 40
          : wId === 'machine_gun'
          ? 42
          : wId === 'derringer'
          ? 46
          : 44
        : 56;
      if (Math.abs(this.camera.fov - targetFov) > 0.08) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 11, dt);
        this.camera.updateProjectionMatrix();
      }
      const eyeY = this.player.y + 1.32;
      const lookPitch = THREE.MathUtils.clamp(-this.camPitch, -1.50, 1.50);
      const cosP = Math.cos(lookPitch);
      const fx = -Math.sin(this.camYaw) * cosP;
      const fy = Math.sin(lookPitch);
      const fz = -Math.cos(this.camYaw) * cosP;

      this.player.yaw = this.camYaw + Math.PI;
      this.camera.position.set(this.player.x, eyeY, this.player.z);
      this._curCamLook.set(this.player.x + fx * 20, eyeY + fy * 20, this.player.z + fz * 20);
      this.camera.lookAt(this._curCamLook);
    } else {
      const lam = this.settings.reducedMotion ? 16 : 7.5;
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-lam * dt));
      this._curCamLook.lerp(_camLook, 1 - Math.exp(-lam * dt));
      this.camera.lookAt(this._curCamLook);
    }

    // Update detailed equipped firearm view-model (barrel points strictly -Z outward from Jeetu's POV)
    if (this._weaponViewMesh) {
      if (inFpsWeaponView) {
        const wId = this.equippedWeaponId;
        this._aimBlend = THREE.MathUtils.damp(this._aimBlend, this.aiming ? 1 : 0, 14, dt);
        const aimT = this._aimBlend;
        // Hide bolt rifle mesh once zoomed fully into the crisp telescopic scope reticle
        this._weaponViewMesh.visible = !(wId === 'bolt_rifle' && aimT > 0.68);
        // Hip-fire -> ADS aligned precisely with each weapon's front sight / 3-dot / bead / scope axis
        const presets = {
          derringer:       { hx: 0.19, hy: -0.175, hz: -0.37, ax: 0, ay: -0.132, az: -0.32 },
          semi_pistol:     { hx: 0.20, hy: -0.175, hz: -0.40, ax: 0, ay: -0.130, az: -0.34 },
          snub_revolver:   { hx: 0.20, hy: -0.165, hz: -0.39, ax: 0, ay: -0.118, az: -0.34 },
          target_revolver: { hx: 0.21, hy: -0.180, hz: -0.46, ax: 0, ay: -0.122, az: -0.39 },
          revolver:        { hx: 0.21, hy: -0.170, hz: -0.43, ax: 0, ay: -0.118, az: -0.37 },
          lever_rifle:     { hx: 0.22, hy: -0.200, hz: -0.56, ax: 0, ay: -0.092, az: -0.46 },
          bolt_rifle:      { hx: 0.23, hy: -0.210, hz: -0.58, ax: 0, ay: -0.120, az: -0.46 },
          machine_gun:     { hx: 0.14, hy: -0.215, hz: -0.56, ax: 0, ay: -0.138, az: -0.46 },
        };
        const p = presets[wId] || presets.revolver;

        const baseX = THREE.MathUtils.lerp(p.hx, p.ax, aimT);
        const baseY = THREE.MathUtils.lerp(p.hy, p.ay, aimT);
        const baseZ = THREE.MathUtils.lerp(p.hz, p.az, aimT);

        const moveBob = Math.min(1, Math.abs(this.player.speed) / 3.8) * (1 - aimT * 0.72);
        const bobX = Math.cos(t * 7.5) * 0.006 * moveBob;
        const bobY = Math.abs(Math.sin(t * 7.5)) * 0.008 * moveBob;
        const reloadDip = this.reloadTimer > 0 ? Math.sin((this.reloadTimer / 0.85) * Math.PI) * 0.16 : 0;
        this.recoilAmt = THREE.MathUtils.damp(this.recoilAmt, 0, 14, dt);

        this._weaponViewMesh.position.set(
          baseX + bobX,
          baseY - bobY - reloadDip + this.recoilAmt * 0.015,
          baseZ + this.recoilAmt * 0.09
        );
        // Outer pivot space: +X right, +Y up, -Z forward. +rotX tilts muzzle UP on recoil!
        this._weaponViewMesh.rotation.set(
          this.recoilAmt * 0.38 - reloadDip * 1.15,
          (1 - aimT) * 0.025,
          0
        );
      } else {
        this._weaponViewMesh.visible = false;
      }
    }

    // Keep tight directional shadow frustum following Jeetu
    this.sun.target.position.set(this.player.x, this.player.y, this.player.z);
    this.sun.position.set(this.player.x + 18, this.player.y + 28, this.player.z + 22);
  }

  equipWeapon(id) {
    const spec = ARMORY_WEAPONS[id];
    if (!spec) return;
    if (this._weaponViewMesh) {
      this.camera.remove(this._weaponViewMesh);
      this._weaponViewMesh = null;
    }
    // Wrap inside outer camera-space pivot so inner barrel (+Z rotated PI) points strictly -Z outward
    const pivot = new THREE.Group();
    const mesh = buildDetailedWeapon(id);
    mesh.rotation.y = Math.PI;
    const viewScale = {
      derringer: 0.86,
      semi_pistol: 0.86,
      snub_revolver: 0.86,
      target_revolver: 0.82,
      revolver: 0.84,
      lever_rifle: 0.76,
      bolt_rifle: 0.74,
      machine_gun: 0.82,
    }[id] || 0.84;
    mesh.scale.setScalar(viewScale);
    pivot.add(mesh);
    // Two-handed Jeetu arms realistically gripping the M249 LMG!
    if (id === 'machine_gun') {
      const pal = WARDROBE_PALETTES.find((p) => p.id === this.wardrobe.paletteId) || WARDROBE_PALETTES[0];
      const arms = buildJeetuArmPair(pal.jacketColor);
      pivot.add(arms.group);
      this._fpsArms = arms;
    } else {
      this._fpsArms = null;
    }
    this.camera.add(pivot);
    this._weaponViewMesh = pivot;
    this.equippedWeaponId = id;
    this.lastPrizeWeaponId = id;
    this.aiming = false;
    this._aimBlend = 0;
    this.firingHeld = false;
    this._keyFireHeld = false;
    this._ptrFireHeld = false;
    this.maxAmmo = spec.magSize;
    this.ammo = spec.magSize;
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.recoilAmt = 0;
    // Face straight out the East doorway toward the balloon gallery when picking up inside the Armory
    if (this.player.x < -51 && this.player.z < 2 && this.player.z > -18) {
      this.camYaw = -Math.PI / 2;
    }
    this.camPitch = 0;
    this.audio.playReload();
    this._showToast(
      spec.fullAuto
        ? `Equipped ${spec.name} — Hold Click/F for full-auto · Right-click/Z to aim · R to reload!`
        : `Equipped ${spec.name} — Click/F to fire · Right-click/Z to aim · R to reload!`
    );
    this._emit(true);
  }

  setAim(on) {
    if (!this.equippedWeaponId) return;
    const next = Boolean(on);
    if (this.aiming === next) return;
    this.aiming = next;
    this._emit(true);
  }

  toggleAim() {
    if (!this.equippedWeaponId) return;
    this.aiming = !this.aiming;
    this.audio.playClick();
    this._emit(true);
  }

  holsterWeapon(silent = false) {
    if (!this.equippedWeaponId && !this._weaponViewMesh) return;
    if (this._weaponViewMesh) {
      this.camera.remove(this._weaponViewMesh);
      this._weaponViewMesh = null;
    }
    this.equippedWeaponId = null;
    this._fpsArms = null;
    this.firingHeld = false;
    this._keyFireHeld = false;
    this._ptrFireHeld = false;
    this.aiming = false;
    this._aimBlend = 0;
    this.ammo = 0;
    this.maxAmmo = 0;
    this.reloadTimer = 0;
    this.recoilAmt = 0;
    this.jeetuRig.root.visible = true;
    this.camPitch = 0.22;
    if (!silent) {
      this.audio.playClick();
      this._showToast('Weapon holstered.');
      this._emit(true);
    }
  }

  reloadWeapon(fromCrate = false) {
    if (!this.equippedWeaponId) return;
    const spec = ARMORY_WEAPONS[this.equippedWeaponId];
    if (!spec) return;
    if (!fromCrate && this.ammo >= spec.magSize) {
      this._showToast(`${spec.shortName} magazine is already full.`);
      return;
    }
    this.reloadTimer = 0.85;
    this.ammo = spec.magSize;
    this.audio.playReload();
    this._showToast(fromCrate ? `Ammo crate topped up! (${spec.magSize}/${spec.magSize})` : `Reloading ${spec.shortName}...`);
    this._emit(true);
  }

  setFiringHeld(on) {
    this.firingHeld = Boolean(on);
    if (this.firingHeld) {
      this.fireWeapon();
    }
  }

  fireWeapon() {
    if (!this.equippedWeaponId || this.activeVehicle || this.state !== M_STATES.PLAYING) return;
    const spec = ARMORY_WEAPONS[this.equippedWeaponId];
    if (!spec || this.fireCooldown > 0 || this.reloadTimer > 0) return;
    if (this.ammo <= 0) {
      this.reloadWeapon();
      return;
    }
    this.audio.unlock();
    this.ammo -= 1;
    this.shotsFired += 1;
    this.fireCooldown = spec.fireCooldown;
    this.recoilAmt = spec.recoil * (this.aiming ? 0.85 : 1.32);
    this.audio.playGunshot(spec.id);

    this.camera.getWorldPosition(this._aimOrigin);
    this.camera.getWorldDirection(this._aimDir);
    const spread = this.aiming ? (spec.fullAuto ? 0.004 : 0) : spec.spread;
    if (spread > 0) {
      this._aimDir.x += (Math.random() - 0.5) * spread;
      this._aimDir.y += (Math.random() - 0.5) * spread;
      this._aimDir.z += (Math.random() - 0.5) * spread;
      this._aimDir.normalize();
    }
    const hit = this.venue?.armory?.raycastBalloon?.(this._aimOrigin, this._aimDir, spec.range);
    if (hit) {
      const prevPop = this.balloonsPopped;
      this.balloonsPopped = this.venue.armory.poppedTotal;
      this.lastPrizeWeaponId = spec.id;
      this.audio.playBalloonPop();
      const crossed = RANGE_MILESTONES.find((m) => prevPop < m.min && this.balloonsPopped >= m.min);
      if (crossed) {
        this.audio.playPrizeFanfare();
        this._showToast(`PRIZE UNLOCKED: ${crossed.label} (${this.balloonsPopped} popped)! Tap Story Card to download!`);
      } else {
        this._showToast(`POP! Balloon target hit (${this.balloonsPopped} popped!)`);
      }
      this._persistSave();
    } else if (this.ammo === 0) {
      this._showToast(`Out of rounds — press R to reload ${spec.shortName}.`);
    }
    this._emit(true);
  }

  /**
   * Render a crisp bright-daylight 3D studio portrait of Jeetu holding the specified weapon
   * into an offscreen WebGLRenderTarget (zero main canvas flicker!) and return a PNG dataURL.
   */
  captureRangePortraitDataUrl(weaponId = '') {
    if (!this.renderer || this._disposed) return '';
    const wId = ARMORY_WEAPONS[weaponId]
      ? weaponId
      : ARMORY_WEAPONS[this.equippedWeaponId]
      ? this.equippedWeaponId
      : this.lastPrizeWeaponId || 'machine_gun';

    const size = 640;
    const rt = new THREE.WebGLRenderTarget(size, size, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0xcce7fc);
    if (this.scene?.environment) {
      studio.environment = this.scene.environment;
    }

    const hemi = new THREE.HemisphereLight(0xf3f9ff, 0xe8cfb0, 1.45);
    const key = new THREE.DirectionalLight(0xfff5e4, 2.1);
    key.position.set(2.4, 3.8, 3.4);
    const rim = new THREE.DirectionalLight(0xffe1e8, 0.85);
    rim.position.set(-2.5, 2.6, -2.2);
    studio.add(hemi, key, rim);

    // Subtle sunlit wooden studio pedestal disc
    const floorGeo = new THREE.CircleGeometry(2.4, 32);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xf4e3cb, roughness: 0.72 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    studio.add(floor);

    // Clone Jeetu in her exact active wardrobe (coat/scarf/hat/crown!)
    const pal = WARDROBE_PALETTES.find((p) => p.id === this.wardrobe.paletteId) || WARDROBE_PALETTES[0];
    const rig = createJeetuRig();
    rig.setWardrobe({
      jacketColor: pal.jacketColor,
      scarfColor: pal.scarfColor,
      hat: this.wardrobe.hat,
      holdingGelato: false,
    });
    rig.animate(0.2, 0, true, false, 'normal');
    rig.setHappyEating(true); // Bright cheerful smile!
    rig.root.rotation.y = 0.24;
    studio.add(rig.root);

    // Pose Jeetu's arms holding the selected weapon naturally!
    const gun = buildDetailedWeapon(wId);
    const isLong = wId === 'machine_gun' || wId === 'lever_rifle' || wId === 'bolt_rifle';
    const { leftArm, rightArm, lHandRig, rHandRig, body, head } = rig.parts;

    if (isLong) {
      // Realistic two-handed cross-body hold so every part of the LMG / rifle shines!
      rightArm.rotation.set(-0.98, 0.0, -0.34);
      leftArm.rotation.set(-1.12, 0.0, 0.56);
      rHandRig.setCurl(0.75);
      lHandRig.setCurl(0.68);
      head.rotation.set(-0.04, -0.18, 0.06);
      gun.rotation.set(0.06, 1.24, -0.18);
      gun.position.set(0.04, 1.32, 0.48);
      const s = wId === 'machine_gun' ? 1.18 : 1.05;
      gun.scale.setScalar(s);
    } else {
      // Confident hero range pose holding pistol/revolver across waist/chest with support hand
      rightArm.rotation.set(-1.18, 0.0, -0.2);
      leftArm.rotation.set(-0.88, 0.0, 0.42);
      rHandRig.setCurl(0.78);
      lHandRig.setCurl(0.55);
      head.rotation.set(-0.03, -0.16, 0.05);
      gun.rotation.set(-0.08, 0.72, -0.14);
      gun.position.set(0.18, 1.48, 0.52);
      gun.scale.setScalar(1.38);
    }
    body.add(gun);

    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    cam.position.set(0.08, 1.82, 2.75);
    cam.lookAt(0.02, 1.62, 0.08);

    const prevTarget = this.renderer.getRenderTarget();
    const prevAutoUpdate = this.renderer.shadowMap.autoUpdate;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.setRenderTarget(rt);
    this.renderer.clear();
    this.renderer.render(studio, cam);

    const pixels = new Uint8Array(size * size * 4);
    this.renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);
    this.renderer.setRenderTarget(prevTarget);
    this.renderer.shadowMap.autoUpdate = prevAutoUpdate;

    // Flip vertically onto 2D canvas and return crisp PNG data URL
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      const imgData = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const srcRow = (size - 1 - y) * size * 4;
        const dstRow = y * size * 4;
        imgData.data.set(pixels.subarray(srcRow, srcRow + size * 4), dstRow);
      }
      ctx.putImageData(imgData, 0, 0);
    }

    // Dispose temporary GPU resources cleanly
    rt.dispose();
    studio.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !m.map) m.dispose?.();
        });
      }
    });

    return c.toDataURL('image/png');
  }

  closeBook() {
    if (!this.activeBook) return;
    this.activeBook = null;
    this.audio.playClick();
    this._emit(true);
  }

  closeWishAltar() {
    if (!this.wishAltarOpen) return;
    this.wishAltarOpen = false;
    this.audio.playClick();
    this._emit(true);
  }

  addWorldTreeWish(text) {
    const clean = String(text || '').trim().slice(0, 90);
    if (!clean || !this.worldTree) return;
    this.worldTree.addWish(clean);
    this.audio.playFountainWish?.();
    this._showToast('Your glowing wish ribbon now sways beneath the World Tree!');
    this._emit(true);
  }

  setExternalPause(paused) {
    const next = Boolean(paused);
    if (this._externalPaused === next) return;
    this._externalPaused = next;
    if (next) {
      if (this._frameId) {
        if (this.isSoftwareGl) clearTimeout(this._frameId);
        else cancelAnimationFrame(this._frameId);
        this._frameId = 0;
      }
      this.audio.stopEngine?.();
    } else if (!this._disposed) {
      this._lastTime = performance.now();
      this._frameId = this.isSoftwareGl
        ? window.setTimeout(this._tick, 24)
        : requestAnimationFrame(this._tick);
    }
  }

  _tick = () => {
    if (this._disposed || this._externalPaused) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
    this._lastTime = now;
    this._elapsed += dt;
    const t = this._elapsed;

    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0) {
        this.toast = null;
        this._emit(true);
      }
    }

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      if (this.reloadTimer === 0) this._emit(true);
    }

    // Continuous full-auto fire for M249 LMG when holding F, HUD Fire, or left mouse
    if (
      this.equippedWeaponId === 'machine_gun' &&
      !this.activeVehicle &&
      this.state === M_STATES.PLAYING &&
      this.fireCooldown <= 0 &&
      this.reloadTimer <= 0
    ) {
      const ptrAuto = this._ptrFireHeld && this._dragDist < 10 && performance.now() - this._ptrDownAt > 110;
      if (this.firingHeld || this._keyFireHeld || ptrAuto) {
        this.fireWeapon();
      }
    }

    const isRiding =
      this.worldMode === 'rail_depart' ||
      this.worldMode === 'space_ascent' ||
      this.worldMode === 'space_cruise' ||
      this.worldMode === 'planet_landing';

    if (isRiding) {
      this._rideTimer += dt;
      if (this.worldMode === 'rail_depart') {
        this.rideProgress = Math.min(1, this._rideTimer / 6.0);
        const leadZ = -8.5 - this.rideProgress * 106.5;
        if (typeof this.railwaySpace._placeConsistStraight === 'function') {
          this.railwaySpace._placeConsistStraight(TRACK_X, 0.44, leadZ, 0);
        } else {
          this.railwaySpace.expressGroup.position.set(TRACK_X, 0.44, leadZ);
          this.railwaySpace.expressGroup.rotation.set(0, 0, 0);
        }
        if (this.rideProgress >= 1) {
          this.worldMode = 'space_ascent';
          this._rideTimer = 0;
          this.rideProgress = 0;
          this.audio.playBoosterIgnite();
          this._emit(true);
        }
      } else if (this.worldMode === 'space_ascent') {
        this.rideProgress = Math.min(1, this._rideTimer / 6.5);
        const curve = this.railwaySpace.launchCurve;
        const lLen = curve.getLength();
        const leadDist = this.rideProgress * lLen;
        if (typeof this.railwaySpace.applyConsistAlongSampler === 'function') {
          this.railwaySpace.applyConsistAlongSampler(leadDist, (s) => {
            if (s <= 0) {
              return { pos: new THREE.Vector3(TRACK_X, 0.44, -115 - s), tan: new THREE.Vector3(0, 0, -1) };
            }
            const u = Math.min(0.999, s / lLen);
            return { pos: curve.getPointAt(u), tan: curve.getTangentAt(u) };
          });
        } else {
          const p = curve.getPoint(this.rideProgress);
          const tan = curve.getTangent(this.rideProgress);
          this.railwaySpace.expressGroup.position.copy(p);
          this.railwaySpace.expressGroup.rotation.set(Math.asin(THREE.MathUtils.clamp(tan.y, -1, 1)), 0, 0);
        }
        const skyCol = new THREE.Color(0x8cc2eb).lerp(new THREE.Color(0x0a1428), this.rideProgress);
        this.scene.background = skyCol;
        if (this.rideProgress >= 1) {
          this.worldMode = 'space_cruise';
          this._rideTimer = 0;
          this.rideProgress = 0;
          this._setWorldLayerVisibility('space');
          this.railwaySpace.enterSpaceFlight();
          this._startCosmicAudio();
          this._cosmicAudio?.playTempleBell?.(0.75);
          if (typeof this.railwaySpace.applyConsistAlongSampler === 'function' && typeof this.railwaySpace.sampleSpaceByDist === 'function') {
            this.railwaySpace.getSpaceTotalLength();
            this.railwaySpace.applyConsistAlongSampler(0, (s) => this.railwaySpace.sampleSpaceByDist(s), { bankAmount: 0 });
          } else if (typeof this.railwaySpace.sampleSpaceFlight === 'function') {
            this.railwaySpace.expressGroup.position.copy(this.railwaySpace.sampleSpaceFlight(0).pos);
          } else {
            this.railwaySpace.expressGroup.position.set(0, 0, 0);
          }
          this.scene.background = new THREE.Color(0x0c132d);
          this._emit(true);
        }
      } else if (this.worldMode === 'space_cruise') {
        this.rideProgress = Math.min(1, this._rideTimer / 30.0);
        if (typeof this.railwaySpace.applyConsistAlongSampler === 'function' && typeof this.railwaySpace.sampleSpaceByDist === 'function') {
          this.railwaySpace.getSpaceTotalLength();
          const { l1, l2, l3 } = this.railwaySpace._spaceArcLens;
          const p = this.rideProgress;
          let leadDist;
          if (p <= 0.24) {
            leadDist = (p / 0.24) * l1;
          } else if (p <= 0.78) {
            leadDist = l1 + ((p - 0.24) / 0.54) * l2;
          } else {
            leadDist = l1 + l2 + ((p - 0.78) / 0.22) * l3;
          }
          const inOrbit = p >= 0.24 && p <= 0.78;
          const bank = inOrbit ? 0.20 : Math.sin(p * Math.PI * 2.0) * 0.06;
          this.railwaySpace.applyConsistAlongSampler(
            leadDist,
            (s) => this.railwaySpace.sampleSpaceByDist(s),
            { bankAmount: bank }
          );
        } else if (typeof this.railwaySpace.sampleSpaceFlight === 'function') {
          const { pos, tan } = this.railwaySpace.sampleSpaceFlight(this.rideProgress);
          this.railwaySpace.expressGroup.position.copy(pos);
          const yaw = Math.atan2(-tan.x, -tan.z);
          const pitch = Math.asin(THREE.MathUtils.clamp(tan.y, -0.8, 0.8));
          const inOrbit = this.rideProgress >= 0.24 && this.rideProgress <= 0.78;
          const bank = inOrbit ? 0.22 : Math.sin(this.rideProgress * Math.PI * 2.0) * 0.08;
          this.railwaySpace.expressGroup.rotation.set(pitch, yaw, bank, 'YXZ');
        } else {
          const bob = Math.sin(t * 1.6) * 0.55;
          this.railwaySpace.expressGroup.position.set(0, bob, -this.rideProgress * 18);
          this.railwaySpace.expressGroup.rotation.set(0, 0, Math.sin(t * 0.8) * 0.04);
        }
        // Synchronized cosmic devotional audio (shankh during wide zoom-out + gentle flute during 360° behind-Sun orbit)
        if (!this._vishnuShankhFired && this.rideProgress >= 0.28) {
          this._vishnuShankhFired = true;
          this._cosmicAudio?.playShankh?.(4.6);
          this._showToast('Beyond the burning Sun, the cosmic form of Lord Vishnu awakens…');
        }
        if (!this._vishnuFluteFired && this.rideProgress >= 0.40) {
          this._vishnuFluteFired = true;
          this._cosmicAudio?.playFlutePhrase?.(0);
        }
        if (!this._vishnuChimeFired && this.rideProgress >= 0.62) {
          this._vishnuChimeFired = true;
          this._cosmicAudio?.playGlowChime?.(1.18);
          this._cosmicAudio?.playFlutePhrase?.(1);
        }
        if (this.rideProgress >= 1) {
          this.worldMode = 'planet_landing';
          this._rideTimer = 0;
          this.rideProgress = 0;
          this._lastLandingTan = null;
          this._stopCosmicAudio();
          this._setWorldLayerVisibility('planet');
          this.railwaySpace.parkTrainOnPlanet();
          this.scene.background = new THREE.Color(0x050411);
          this._showToast('Approaching the Floating Continent of Asgard…');
          this._emit(true);
        }
      } else if (this.worldMode === 'planet_landing') {
        this.rideProgress = Math.min(1, this._rideTimer / 7.2);
        this.scene.background = new THREE.Color(0x050411);
        const curve = this.railwaySpace.landingCurve;
        if (curve && typeof this.railwaySpace.applyConsistAlongSampler === 'function') {
          const cLen = curve.getLength();
          const ease = 1 - Math.pow(1 - this.rideProgress, 2.0);
          const leadDist = ease * cLen;
          this.railwaySpace.applyConsistAlongSampler(leadDist, (s) => {
            if (s <= 0) {
              const p0 = curve.getPointAt(0);
              const t0 = curve.getTangentAt(0.001);
              return { pos: p0.clone().addScaledVector(t0, s), tan: t0 };
            }
            const u = Math.min(0.999, s / cLen);
            return { pos: curve.getPointAt(u), tan: curve.getTangentAt(Math.max(0.001, u)) };
          }, { bankAmount: 0.08 * (1 - ease) });
        }
        if (this.rideProgress >= 1) {
          this._lastLandingTan = null;
          this.railwaySpace.parkTrainOnPlanet();
          this._enterPlanetRoam();
        }
      }
    } else if (this.state === M_STATES.PLAYING) {
      this._updateMovement(dt);
    }

    if (this.worldMode === 'village') {
      this._updateFinaleChoreography(dt, t);
    }

    // Update streamed GLB cities, inter-city 3-car express train, grand landmarks, smart traffic & Railway/Space/Planet assemblies
    this.asiaAssets?.update(dt);
    this.littleTokyo?.update(dt);
    this.interCityTransit?.update(dt);
    this.grandCities?.update(dt);
    this.cityTraffic?.update(dt, this.interCityTransit?.tramPos || null);
    this.worldTree?.update(dt, this.camera.position);

    // Smooth Day / Sunset / Night atmosphere crossfade (sky, sun, hemi fill)
    this._todFactor = THREE.MathUtils.damp(this._todFactor, this._todTarget, 2.0, dt);
    if (this.worldMode === 'village') {
      const f = this._todFactor;
      if (f <= 0.55) {
        const u = f / 0.55;
        this.scene.background.lerpColors(_daySky, _sunSky, u);
        this.sun.color.lerpColors(_daySun, _sunsetSun, u);
        this.sun.intensity = THREE.MathUtils.lerp(1.88, 1.35, u);
        this.hemi.intensity = THREE.MathUtils.lerp(1.24, 0.85, u);
        this.hemi.color.lerpColors(_dayHemi, _sunsetHemi, u);
      } else {
        const u = (f - 0.55) / 0.45;
        this.scene.background.lerpColors(_sunSky, _nitSky, u);
        this.sun.color.lerpColors(_sunsetSun, _nightSun, u);
        this.sun.intensity = THREE.MathUtils.lerp(1.35, 0.58, u);
        this.hemi.intensity = THREE.MathUtils.lerp(0.85, 0.46, u);
        this.hemi.color.lerpColors(_sunsetHemi, _nightHemi, u);
      }
      // Subtle ambient distant express train horn when passing near player
      this._trainHornCooldown = Math.max(0, this._trainHornCooldown - dt);
      if (this.interCityTransit?.tramPos && this._trainHornCooldown <= 0 && !this.tramRide.active) {
        const dTrain = Math.hypot(
          this.player.x - this.interCityTransit.tramPos.x,
          this.player.z - this.interCityTransit.tramPos.z
        );
        if (dTrain < 28 && (this.interCityTransit.tramSpeed || 0) > 2.5) {
          this._trainHornCooldown = 22.0;
          this.audio.playTrainHorn?.();
        }
      }
    }
    if (this.tramRide.active && this.interCityTransit) {
      this.player.x = this.interCityTransit.tramPos.x;
      this.player.y = this.interCityTransit.tramPos.y + 0.85;
      this.player.z = this.interCityTransit.tramPos.z;
      this.player.yaw = this.interCityTransit.tramYaw;
      this.player.speed = 0;
      const nextZone = this.venue.getZoneAt(this.player.x, 0, this.player.z);
      if (nextZone !== this.zoneId) this.zoneId = nextZone;
    }
    this.railwaySpace?.update(t, dt, {
      mode: this.worldMode,
      progress: this.rideProgress,
      doorsOpen: this.worldMode === 'village' || this.worldMode === 'planet_roam',
      camera: null,
    });

    // Sync character transforms & animations
    this.jeetuRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.jeetuRig.root.rotation.y = this.player.yaw;
    if (this._finalePhase !== 'hug') {
      const pose = this.activeVehicle
        ? this.activeVehicle.spec.kind === 'supercar'
          ? 'drive_car'
          : 'drive_scooter'
        : 'normal';
      this.jeetuRig.animate(t, this.player.speed, true, false, pose);
    }
    if (this.worldMode === 'village') {
      if (this._finalePhase !== 'hug') {
        this.jaiuuRig.animate(t, false, false);
      }
      this.cowRig.animate(t, 0, 0, false, 4.0);
      this.npcs.forEach(({ rig, data }) => {
        const talking = this.state === M_STATES.DIALOGUE && this.activeDialogue?.npcId === data.id;
        rig.animate(t, talking, false, false);
      });
      if (this._finalePhase === 'none') {
        this.friends.forEach((f) => f.rig.animate(t, false, false, false));
      }
      const confettiActive = this.cakeSliced || this._finalePhase === 'done';
      const farFromVillage =
        this.zoneId === 'grand_prix' && Math.hypot(this.player.x, this.player.z - 25) > 74;
      this.venue.update(dt, t, 0, this.candlesLit, confettiActive, farFromVillage);
    }
    this._updateCamera(dt, t);
    // Update coronal plume billboard & world-anchored colossal Lord Vishnu directly after camera update!
    if (this.railwaySpace?._coronaPlumeMesh && this.worldMode === 'space_cruise') {
      this.railwaySpace._coronaPlumeMesh.lookAt(this.camera.position);
    }
    if (this.railwaySpace?.vishnuApparition) {
      this.railwaySpace.vishnuApparition.updateWorldAnchored(
        dt,
        this.camera,
        this.worldMode === 'space_cruise' ? this.rideProgress : 0,
        this.worldMode === 'space_cruise',
        this.railwaySpace.vishnuWorldPos,
        this.railwaySpace.vishnuWorldHeight
      );
    }

    // Smart shadow map throttling: re-render shadow pass only when player moves > 2.0 m
    if (!this.isSoftwareGl && this.renderer.shadowMap.enabled) {
      const movedSq =
        (this.player.x - this._lastShadowX) ** 2 + (this.player.z - this._lastShadowZ) ** 2;
      if (movedSq > 4.0 && now - this._lastShadowAt > 240) {
        this.renderer.shadowMap.needsUpdate = true;
        this._lastShadowX = this.player.x;
        this._lastShadowZ = this.player.z;
        this._lastShadowAt = now;
      }
    }

    try {
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      console.error('[MysteryEngine] Render frame failed:', err);
      this._disposed = true;
      return;
    }

    this._emit(false);

    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext();
      if (!gl || typeof gl.fenceSync !== 'function') {
        this._frameId = window.setTimeout(this._tick, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        this._frameId = window.setTimeout(this._tick, 90);
        return;
      }
      const started = performance.now();
      const poll = () => {
        if (this._disposed) {
          try { gl.deleteSync(sync); } catch {}
          return;
        }
        let st;
        try {
          st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        } catch {
          try { gl.deleteSync(sync); } catch {}
          this._frameId = window.setTimeout(this._tick, 90);
          return;
        }
        if (st === gl.UNSIGNALED && performance.now() - started < 1500) {
          this._frameId = window.setTimeout(poll, 10);
        } else {
          try { gl.deleteSync(sync); } catch {}
          this._frameId = window.setTimeout(this._tick, 80);
        }
      };
      this._frameId = window.setTimeout(poll, 10);
    } else {
      this._frameId = requestAnimationFrame(this._tick);
    }
  };

  _emit(force) {
    if (!this.onSnapshot) return;
    const hz = this.activeVehicle ? 10 : 6;
    if (!force && Math.floor(this._elapsed * hz) === this._lastEmitTick) return;
    this._lastEmitTick = Math.floor(this._elapsed * hz);
    const ch = CHAPTERS.find((c) => c.id === this.chapterId) || CHAPTERS[0];
    this.onSnapshot({
      state: this.state,
      chapter: ch,
      zone: ZONES[this.zoneId] || ZONES.street,
      hasSave: Boolean(this.hasSave),
      nearby: this.nearby,
      activeClue: this.activeClue,
      activeDialogue: this.activeDialogue,
      inspectedClues: [...this.inspectedClues],
      talkedNpcs: [...this.talkedNpcs],
      flags: { ...this.flags },
      timelineEntries: [...this.timelineEntries],
      envelopeOpened: this.envelopeOpened,
      puzzles: { ...this.puzzles },
      favors: { ...this.favors },
      deductionLinks: [...this.deductionLinks],
      photoFrames: [...this.photoFrames],
      collectedStamps: [...this.collectedStamps],
      wardrobe: { ...this.wardrobe },
      playerPos: { x: this.player.x, y: this.player.y, z: this.player.z, yaw: this.player.yaw },
      photoMode: this.photoMode,
      activeBenchView: this.activeBenchView,
      activePostcard: this.activePostcard,
      timeOfDay: this.timeOfDay,
      postcards: POSTCARD_VIEWPOINTS,
      carouselRide: this.carouselRide,
      carouselSpeed: this.carouselSpeed,
      activeVehicle: this.activeVehicle
        ? {
            id: this.activeVehicle.spec.id,
            kind: this.activeVehicle.spec.kind,
            name: this.activeVehicle.spec.name,
            subtitle: this.activeVehicle.spec.subtitle,
            plate: this.activeVehicle.spec.plate,
            bodyColor: this.activeVehicle.spec.bodyColor,
            speedKmh: Math.round(Math.abs(this.activeVehicle.speed) * (this.activeVehicle.spec.kind === 'supercar' ? 11.2 : 6.2)),
            maxKmh: Math.round(this.activeVehicle.spec.maxSpeed * (this.activeVehicle.spec.kind === 'supercar' ? 11.2 : 6.2)),
            rpmRatio: Math.min(1, Math.abs(this.activeVehicle.speed) / this.activeVehicle.spec.maxSpeed),
            gear:
              this.activeVehicle.speed < -0.4
                ? 'R'
                : Math.abs(this.activeVehicle.speed) < 0.35
                ? 'N'
                : this.activeVehicle.spec.kind === 'scooter'
                ? 'D'
                : String(Math.min(7, 1 + Math.floor((Math.abs(this.activeVehicle.speed) / this.activeVehicle.spec.maxSpeed) * 6.5))),
            camMode: this.vehicleCamMode,
            boosting: Boolean(this.manualBoostHeld || this.keys.shift || this.boostTimer > 0),
            braking: Boolean(this.driveInput.brake > 0.1 || this.keys.s || this.driveInput.handbrake || this.keys.space),
          }
        : null,
      sprinting: Boolean(this.keys.shift || this.sprintHeld),
      vehiclesList: (this.venue?.vehicles || []).map((v) => ({
        id: v.spec.id,
        kind: v.spec.kind,
        name: v.spec.name,
        x: v.x,
        z: v.z,
        yaw: v.yaw,
        bodyColor: v.spec.bodyColor,
      })),
      racing: {
        onTrack: this.zoneId === 'grand_prix' || this.lapRunning,
        lapRunning: this.lapRunning,
        currentLapMs: Math.round(this.currentLapMs),
        bestLapMs: this.bestLapMs,
        nextCheckpoint: this.nextCheckpoint,
        sectorDeltaMs: this.sectorDeltaMs,
        starsCollected: this.trackStars.size,
        starsTotal: 8,
        boosting: Boolean(this.manualBoostHeld || this.keys.shift || this.boostTimer > 0),
        countdown: this._countdownTimer > 0 ? this._countdownStep : this._goGreenTimer > 0 ? -1 : 0,
        ghostActive: Boolean(this._bestGhost && this._bestGhost.length > 2),
        questComplete: this.trackQuestComplete,
        trackLiveryOn: this.trackLiveryOn,
        gpLoopPoints: this._gpLoopPoints || [],
        gpGates: GP_CROSSING_GATES.map((g) => ({ id: g.id, side: g.side, x: g.x, z: g.z, label: g.label })),
        gpStars: (this.venue?.grandPrix?.stars || []).map((s) => ({
          id: s.id,
          x: s.x,
          z: s.z,
          collected: s.collected,
        })),
        rivals: (this.venue?.grandPrix?.rivals || []).map((rv) => ({
          id: rv.id,
          x: rv.x,
          z: rv.z,
          color: rv.color,
        })),
      },
      armory: (() => {
        const prog = getRangeProgress(this.balloonsPopped);
        const pal = WARDROBE_PALETTES.find((p) => p.id === this.wardrobe.paletteId) || WARDROBE_PALETTES[0];
        const acc = this.shotsFired > 0
          ? Math.min(100, Math.round((this.balloonsPopped / this.shotsFired) * 100))
          : 100;
        const eqSpec = this.equippedWeaponId ? ARMORY_WEAPONS[this.equippedWeaponId] : null;
        return {
          weaponId: this.equippedWeaponId || null,
          weaponName: eqSpec?.name || '',
          shortName: eqSpec?.shortName || '',
          fullAuto: Boolean(eqSpec?.fullAuto),
          ammo: eqSpec ? this.ammo : 0,
          maxAmmo: eqSpec ? this.maxAmmo : 0,
          reloading: eqSpec ? this.reloadTimer > 0 : false,
          aiming: eqSpec ? this.aiming : false,
          balloonsPopped: this.balloonsPopped,
          shotsFired: this.shotsFired,
          accuracyPct: acc,
          tier: prog.tier,
          nextMilestone: prog.nextMilestone,
          nextLabel: prog.nextLabel,
          unlockedCard: prog.unlockedCard,
          prizeWeaponId: eqSpec ? eqSpec.id : this.lastPrizeWeaponId || 'machine_gun',
          outfitLabel: pal.label,
        };
      })(),
      activeBook: this.activeBook,
      wishAltarOpen: Boolean(this.wishAltarOpen),
      worldTreeWishes: this.worldTree?.wishes ? [...this.worldTree.wishes] : [],
      cupcakesCollected: this.cupcakesCollected,
      worldMode: this.worldMode,
      rideProgress: this.rideProgress,
      rideCam: this.rideCam,
      asgardPreset: this.asgardPreset,
      asgardQuality: this.asgardQuality,
      asgardIntroActive: this.asgardIntroActive,
      asgardIntroShotLabel: this.asgardIntroShotLabel,
      reunionMet: this.reunionMet,
      reunionCardOpen: this.reunionCardOpen,
      tram: {
        active: this.tramRide.active,
        camMode: this.tramRide.camMode,
        stopName: this.interCityTransit?.getCurrentStop()?.name || "Jeetu's World South",
        stopCity: this.interCityTransit?.getCurrentStop()?.city || "Jeetu's World",
        nextStopName: this.interCityTransit?.getNextStop()?.name || 'Little Tokyo East',
        waiting: (this.interCityTransit?.tramStopTimer || 0) > 0,
        tramX: this.interCityTransit?.tramPos?.x ?? 0,
        tramZ: this.interCityTransit?.tramPos?.z ?? 74,
        loopPoints: this._tramLoopPoints || [],
        stops: TRAM_STOPS.map((s) => ({ id: s.id, name: s.name, city: s.city, x: s.x, z: s.z })),
      },
      asiaStats: this.asiaStats,
      toast: this.toast,
      muted: this.muted,
      settings: { ...this.settings },
      candlesLit: this.candlesLit,
      cakeSliced: this.cakeSliced,
    });
  }

  dispose() {
    this._disposed = true;
    cancelAnimationFrame(this._frameId);
    clearTimeout(this._frameId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPtrDown);
    window.removeEventListener('pointermove', this._onPtrMove);
    window.removeEventListener('pointerup', this._onPtrUp);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.asiaAssets?.dispose();
    this.littleTokyo?.dispose();
    this.interCityTransit?.dispose();
    this.grandCities?.dispose();
    this.cityTraffic?.dispose();
    this.worldTree?.dispose();
    this.railwaySpace?.vishnuApparition?.dispose();
    this._cosmicAudio?.dispose();
    this.audio.dispose();
    this.venue.dispose();
    this.pbr.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
