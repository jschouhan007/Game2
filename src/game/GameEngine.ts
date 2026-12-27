import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { WORLDS } from '../data/worlds';
import { LEVEL_QUESTS } from '../data/guideQuestsConfig';
import {
  CharacterStyle,
  NearbyPrompt,
  SaveData,
  TimeOfDay,
  ValleyZoneId,
  WeatherMode,
  WorldId,
} from '../types/game';
import { audio } from '../utils/audio';
import { createJeetuCharacter, createMochiCompanion, MochiRig, PlayerRig } from './characters';
import {
  buildBirthdayFinaleScene,
  BuiltBirthdayFinale,
  FinaleGuestMode,
} from './birthdayFinaleScene';
import {
  AssetLoadStats,
  getAssetLoadStats,
  resetWorldAssetStats,
} from './externalAssets';
import { buildQuestOverlay, ObjectiveScreenState, QuestOverlayHandle } from './level1Quest';
import { resolveWorldPosition, sampleWorldGround } from './physics';
import { createContactShadowTexture } from './textures';
import { buildWorldScene, BuiltWorld } from './worldBuilders';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

export type CameraInspectionPreset = 'play' | 'overview' | 'tree' | 'pond' | 'cliff';

export interface EngineDiagnostics {
  webglAvailable: boolean;
  webglVersion: string;
  gpuRenderer: string;
  isSoftwareGl: boolean;
  rendererStatus: 'ok' | 'fallback' | 'context_lost' | 'error';
  contextLost: boolean;
  composerActive: boolean;
  currentWorldId: WorldId;
  canvasWidth: number;
  canvasHeight: number;
  devicePixelRatio: number;
  cameraPos: [number, number, number];
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  jsHeapMb: number | null;
  jsErrors: string[];
  assetStats: AssetLoadStats;
}

export interface EngineCallbacks {
  onNearbyChange: (prompt: NearbyPrompt | null) => void;
  onInteract: (id: string, kind: string, meta?: Record<string, string | number>) => void;
  onQuestStepReached?: (stepId: string, stepIndex: number, isFinal: boolean) => void;
  onObjectiveScreenChange?: (state: ObjectiveScreenState) => void;
  onFinaleSurprise?: () => void;
  onFinaleGuestTap?: (guestId: string) => void;
  onFinaleGiftsTap?: () => void;
  onFinaleExhibitTap?: (exhibitId: string) => void;
  onFinaleExhibitChange?: (exhibitId: string | null) => void;
  onFatalError?: (message: string) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export class JeetuGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private accentPool: THREE.PointLight;
  private shadowTex: THREE.Texture;
  private isSoftwareGl: boolean;
  private webglVersion = 'unknown';
  private gpuRenderer = 'unknown';
  private rendererStatus: EngineDiagnostics['rendererStatus'] = 'ok';
  private contextLost = false;
  private composerActive = false;
  private maxAnisotropy: number;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private defaultEnv: THREE.Texture;
  private currentWorldId: WorldId = 'welcome_garden';
  private resizeObserver: ResizeObserver | null = null;

  private player: PlayerRig;
  private mochi: MochiRig;
  private currentWorld: BuiltWorld | null = null;
  private saveRef: { current: SaveData };
  private callbacks: EngineCallbacks;

  private playerPos = new THREE.Vector3(0, 0, 14);
  private playerYaw = Math.PI;
  private playerVel = new THREE.Vector3();
  private playerVy = 0;
  private airborne = false;
  private squashY = 1.0;
  private stepDustTimer = 0;
  private prevYaw = Math.PI;

  private mochiPos = new THREE.Vector3(1.4, 0, 15.2);
  private mochiHappyTimer = 0;
  private celebrateTimer = 0;
  private waveTimer = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private currentSlope = 0;
  private isClimbing = false;

  private camYaw = 0;
  private camPitch = 0.42;
  private camDistance = 12.6;
  private actualCamDist = 12.6;
  private camTargetPos = new THREE.Vector3();
  private camDesiredPos = new THREE.Vector3();
  private screenShake = 0;
  private inspectPreset: CameraInspectionPreset = 'play';

  // Day-night cycle, weather & interactive valley modes
  private timeOfDay: TimeOfDay = 'afternoon';
  private weather: WeatherMode = 'clear';
  private nightFactor = 0;
  private photoMode = false;
  private ridingBoat = false;
  private boatSpeed = 0;
  private sittingOnBench = false;
  private footstepTimer = 0;
  private rainLines: THREE.LineSegments;
  private rainMat: THREE.LineBasicMaterial;
  private extraPetals: THREE.Points;
  private extraPetalsMat: THREE.PointsMaterial;
  private skyTargetColor = new THREE.Color();
  private fogTargetColor = new THREE.Color();
  private hemiSkyTarget = new THREE.Color();
  private hemiGndTarget = new THREE.Color();
  private keyTargetColor = new THREE.Color();
  private _curBgColor = new THREE.Color();

  // Active quest overlay (Level 1 footprints -> torn note)
  private questOverlay: QuestOverlayHandle | null = null;
  private questStepIndex = 0;
  private questCompleted = false;
  private lastObjEmitMs = 0;

  // Grand Finale Birthday Celebration mode (preserves existing valley untouched)
  private finaleActive = false;
  private finaleScene: BuiltBirthdayFinale | null = null;
  private finalePhase: 'arrival_walk' | 'surprise' | 'invite' | 'song' | 'blow' | 'swipe' | 'celebrate' = 'arrival_walk';
  private finaleSunsetTime = 0;
  private finaleCamOverride: 'none' | 'arrival' | 'cake' | 'fireworks' = 'none';
  private finaleCamTimer = 0;
  private finaleLookTarget = new THREE.Vector3();
  private finaleDesiredCam = new THREE.Vector3();
  private pointerDownX = 0;
  private pointerDownY = 0;
  private raycaster = new THREE.Raycaster();
  private ndcPointer = new THREE.Vector2();
  private savedValleyPos = new THREE.Vector3();
  private lastExhibitId: string | null = null;

  private titleMode = true;
  private paused = false;
  private runToggled = false;
  private cameraTurnDir = 0;
  private keys = new Set<string>();
  private joystick = { x: 0, y: 0 };
  private pointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activeTouches = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;

  private particlePool: Particle[] = [];
  private particleGroup = new THREE.Group();
  private particleGeo = new THREE.OctahedronGeometry(0.16, 0);
  private dustGeo = new THREE.SphereGeometry(0.14, 7, 6);

  private frameId = 0;
  private disposed = false;
  private elapsedTime = 0;
  private lastFrameMs = 0;
  private lastNearbyId: string | null = null;
  private currentNearby: NearbyPrompt | null = null;

  // Live diagnostics tracking
  private fpsSamples = 0;
  private fpsAccumMs = 0;
  private currentFps = 0;
  private lastFrameDurationMs = 0;
  private jsErrors: string[] = [];

  private _forward = new THREE.Vector3();
  private _right = new THREE.Vector3();
  private _move = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    initialSave: SaveData,
    saveRef: { current: SaveData },
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.saveRef = saveRef;
    this.callbacks = callbacks;

    const probeInfo = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl2 = probeCanvas.getContext('webgl2');
        const gl = gl2 ?? probeCanvas.getContext('webgl');
        if (!gl) {
          return { available: false, version: 'none', gpu: 'No WebGL context', software: true };
        }
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || 'unknown');
        const version = gl2 ? 'WebGL2' : 'WebGL1';
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return {
          available: true,
          version,
          gpu,
          software: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
        };
      } catch (err) {
        return {
          available: false,
          version: 'error',
          gpu: String(err),
          software: true,
        };
      }
    })();

    this.webglVersion = probeInfo.version;
    this.gpuRenderer = probeInfo.gpu;
    this.isSoftwareGl = probeInfo.software;

    if (!probeInfo.available) {
      this.rendererStatus = 'error';
      const msg = 'WebGL is unavailable in this browser or preview environment. Enable hardware acceleration or open in a WebGL-capable browser.';
      this.recordError(msg);
      this.callbacks.onFatalError?.(msg);
      throw new Error(msg);
    }

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch (err) {
      this.rendererStatus = 'error';
      const msg = `Failed to initialize WebGLRenderer: ${String(err)}`;
      this.recordError(msg);
      this.callbacks.onFatalError?.(msg);
      throw new Error(msg);
    }

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-label', 'JEETU 3D Adventure Canvas');

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const initW = Math.max(1, container.clientWidth || window.innerWidth);
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(initW, initH, false);
    container.appendChild(canvas);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      this.defaultEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.defaultEnv;
    } finally {
      pmrem.dispose();
    }

    this.camera = new THREE.PerspectiveCamera(48, initW / initH, 0.5, 460);

    // Balanced cinematic outdoor PBR lighting (zero white clipping)
    this.hemiLight = new THREE.HemisphereLight('#8ec5ff', '#4a6b44', 0.45);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#ffe5bd', 1.65);
    this.keyLight.position.set(22, 30, 16);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -46;
    this.keyLight.shadow.camera.right = 46;
    this.keyLight.shadow.camera.top = 46;
    this.keyLight.shadow.camera.bottom = -46;
    this.keyLight.shadow.camera.far = 160;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#a5c4ff', 0.36);
    this.rimLight.position.set(-22, 16, -24);
    this.scene.add(this.rimLight);

    this.accentPool = new THREE.PointLight('#ffd699', 3.2, 22, 1.8);
    this.accentPool.position.set(0, 3.8, 0);
    this.scene.add(this.accentPool);

    this.shadowTex = createContactShadowTexture();
    this.player = createJeetuCharacter(initialSave.characterStyle, this.shadowTex);
    this.mochi = createMochiCompanion(this.shadowTex);
    this.scene.add(this.player.group);
    this.scene.add(this.mochi.group);
    this.scene.add(this.particleGroup);

    // Player-following slanted rain streaks volume
    const RAIN_COUNT = 320;
    const rainPos = new Float32Array(RAIN_COUNT * 6);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 24;
      const rz = (Math.random() - 0.5) * 44;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx - 0.14;
      rainPos[i * 6 + 4] = ry - 1.15;
      rainPos[i * 6 + 5] = rz - 0.08;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: '#cbe3ff',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Extra drifting blossom petals volume for 'petals' weather
    const PETAL_COUNT = 160;
    const petalPos = new Float32Array(PETAL_COUNT * 3);
    for (let i = 0; i < PETAL_COUNT; i++) {
      petalPos[i * 3] = (Math.random() - 0.5) * 42;
      petalPos[i * 3 + 1] = Math.random() * 18;
      petalPos[i * 3 + 2] = (Math.random() - 0.5) * 42;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
    this.extraPetalsMat = new THREE.PointsMaterial({
      color: '#ffc0de',
      size: 0.3,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.extraPetals = new THREE.Points(petalGeo, this.extraPetalsMat);
    this.extraPetals.visible = false;
    this.scene.add(this.extraPetals);

    // Mount standalone Level 1 quest trail (footprints + torn note + floating golden arrow)
    const activeQuest = LEVEL_QUESTS[0];
    if (activeQuest) {
      this.questCompleted = initialSave.completedQuestIds.includes(activeQuest.id);
      this.questOverlay = buildQuestOverlay(activeQuest);
      this.questOverlay.group.visible = !this.questCompleted;
      this.scene.add(this.questOverlay.group);
    }

    this.loadWorld(initialSave.currentWorldId, initialSave);

    if (!this.isSoftwareGl) {
      try {
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.max(1, Math.floor(initW / 2)), Math.max(1, Math.floor(initH / 2))),
          0.12,
          0.28,
          1.28
        );
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new OutputPass());
        this.composerActive = true;
      } catch (err) {
        this.composer?.dispose();
        this.composer = null;
        this.bloomPass = null;
        this.composerActive = false;
        this.rendererStatus = 'fallback';
        this.recordError(`PostFX fallback to direct render: ${String(err)}`);
      }
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch (err) {
        this.recordError(`Shader pre-compile warning: ${String(err)}`);
      }
    } else {
      this.rendererStatus = 'fallback';
    }

    this.bindEvents();
    this.lastFrameMs = performance.now();
    this.loop();
  }

  private recordError(msg: string) {
    console.warn('[JEETU Engine]', msg);
    if (!this.jsErrors.includes(msg) && this.jsErrors.length < 20) {
      this.jsErrors.push(msg);
    }
  }

  public clearJsErrors() {
    this.jsErrors = [];
  }

  public setCameraPreset(preset: CameraInspectionPreset) {
    this.inspectPreset = preset;
    if (preset === 'play') {
      this.camYaw = 0;
      this.camPitch = 0.42;
      this.camDistance = 12.6;
    }
  }

  public getDiagnosticsSnapshot(): EngineDiagnostics {
    const info = this.renderer.info;
    const perfWithMem = performance as Performance & { memory?: { usedJSHeapSize: number } };
    const jsHeapMb = perfWithMem.memory
      ? Math.round((perfWithMem.memory.usedJSHeapSize / (1024 * 1024)) * 10) / 10
      : null;

    return {
      webglAvailable: this.rendererStatus !== 'error',
      webglVersion: this.webglVersion,
      gpuRenderer: this.gpuRenderer,
      isSoftwareGl: this.isSoftwareGl,
      rendererStatus: this.rendererStatus,
      contextLost: this.contextLost,
      composerActive: this.composerActive,
      currentWorldId: this.currentWorldId,
      canvasWidth: this.renderer.domElement.width,
      canvasHeight: this.renderer.domElement.height,
      devicePixelRatio: this.renderer.getPixelRatio(),
      cameraPos: [
        Math.round(this.camera.position.x * 100) / 100,
        Math.round(this.camera.position.y * 100) / 100,
        Math.round(this.camera.position.z * 100) / 100,
      ],
      fps: this.currentFps,
      frameTimeMs: Math.round(this.lastFrameDurationMs * 10) / 10,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      programs: info.programs?.length ?? 0,
      jsHeapMb,
      jsErrors: [...this.jsErrors],
      assetStats: getAssetLoadStats(),
    };
  }

  public loadWorld(worldId: WorldId, save: SaveData = this.saveRef.current) {
    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.root);
      this.currentWorld.dispose();
      this.currentWorld = null;
    }

    this.currentWorldId = worldId;
    this.inspectPreset = 'play';
    resetWorldAssetStats(worldId);

    const cfg = WORLDS[worldId];
    this.scene.fog = new THREE.Fog(cfg.fogColor, 68, 195);
    this.scene.background = new THREE.Color(cfg.skyBottom);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = Math.min(0.48, cfg.hemiIntensity * 0.44);
    this.keyLight.color.set(cfg.keyColor);
    this.keyLight.intensity = Math.min(1.65, cfg.keyIntensity * 0.72);
    this.keyLight.position.set(...cfg.keyPos);
    this.accentPool.color.set(cfg.accentHex);

    this.scene.environment = this.defaultEnv;
    this.scene.environmentIntensity = 0.52;

    try {
      this.currentWorld = buildWorldScene(worldId, save, this.shadowTex, this.maxAnisotropy);
      this.scene.add(this.currentWorld.root);
    } catch (err) {
      const msg = `World build error (${worldId}): ${String(err)}`;
      this.recordError(msg);
      this.callbacks.onFatalError?.(msg);
      return;
    }

    const spawnGround = sampleWorldGround(
      this.currentWorld.physics,
      cfg.spawnPos[0],
      cfg.spawnPos[1],
      0.5,
      0,
      0,
      1.2
    );
    const mochiSpawnGround = sampleWorldGround(
      this.currentWorld.physics,
      cfg.spawnPos[0] + 1.5,
      cfg.spawnPos[1] + 1.2,
      0.5,
      0,
      0,
      1.2
    );
    this.playerPos.set(cfg.spawnPos[0], spawnGround.groundY, cfg.spawnPos[1]);
    this.playerVel.set(0, 0, 0);
    this.playerVy = 0;
    this.airborne = false;
    this.waveTimer = 0;
    this.coyoteTimer = 0.14;
    this.jumpBufferTimer = 0;
    this.currentSlope = 0;
    this.isClimbing = false;
    this.squashY = 1;
    this.playerYaw = Math.PI;
    this.prevYaw = Math.PI;
    this.mochiPos.set(cfg.spawnPos[0] + 1.5, mochiSpawnGround.groundY, cfg.spawnPos[1] + 1.2);
    this.camYaw = 0;
    this.actualCamDist = this.camDistance;
    this.ridingBoat = false;
    this.boatSpeed = 0;
    this.sittingOnBench = false;
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerYaw;
    this.mochi.group.position.copy(this.mochiPos);
    this.lastNearbyId = null;
    this.currentNearby = null;
    this.callbacks.onNearbyChange(null);
  }

  public setTitleMode(active: boolean) {
    this.titleMode = active;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.keys.clear();
  }

  public setRunToggled(val: boolean) {
    this.runToggled = val;
  }

  public setJoystick(x: number, y: number) {
    this.joystick.x = x;
    this.joystick.y = y;
  }

  public setCameraTurn(dir: -1 | 0 | 1) {
    this.cameraTurnDir = dir;
  }

  private haptic(ms = 16) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore unsupported environments
    }
  }

  public setTimeOfDay(mode: TimeOfDay) {
    this.timeOfDay = mode;
  }

  public setWeather(mode: WeatherMode) {
    this.weather = mode;
    this.rainLines.visible = mode === 'rain';
    this.extraPetals.visible = mode === 'petals';
  }

  public setPhotoMode(active: boolean) {
    this.photoMode = active;
  }

  public setQuestProgress(stepIndex: number, completed: boolean) {
    this.questStepIndex = stepIndex;
    this.questCompleted = completed;
    if (this.questOverlay) {
      this.questOverlay.group.visible = !completed;
    }
    if (completed) {
      this.callbacks.onObjectiveScreenChange?.({
        active: false,
        label: '',
        x: 0,
        y: 0,
        angleDeg: 0,
        distance: 0,
        onScreen: false,
      });
    }
  }

  public isRidingBoat(): boolean {
    return this.ridingBoat;
  }

  public isSitting(): boolean {
    return this.sittingOnBench;
  }

  public teleportToZone(zone: ValleyZoneId) {
    const world = this.currentWorld;
    if (!world) return;
    if (this.ridingBoat) this.toggleRowboat();
    this.sittingOnBench = false;
    const cfg = WORLDS[this.currentWorldId];
    const coords: Record<ValleyZoneId, [number, number]> = {
      center: [cfg.spawnPos[0], cfg.spawnPos[1]],
      farm: [-28.5, 2.0],
      village: [39.0, 4.0],
      bridge: [20.5, 2.0],
      kids: [38.5, 13.5],
    };
    const [tx, tz] = coords[zone];
    const g = sampleWorldGround(world.physics, tx, tz, 1.0, 0, 0, 2.5);
    this.playerPos.set(tx, g.groundY, tz);
    this.playerVel.set(0, 0, 0);
    this.playerVy = 0;
    this.airborne = false;
    const mg = sampleWorldGround(world.physics, tx + 1.4, tz + 1.1, 1.0, 0, 0, 2.5);
    this.mochiPos.set(tx + 1.4, mg.groundY, tz + 1.1);
    this.spawnBurst('#ffd98a', 14, true, g.groundY + 1.2);
    this.haptic(14);
  }

  public petMochi() {
    if (this.titleMode || this.paused) return;
    this.mochiHappyTimer = 2.8;
    this.waveTimer = Math.max(this.waveTimer, 1.0);
    audio.playPetMochi();
    this.haptic(20);
    this.spawnBurst('#ff85b3', 16, false, this.mochiPos.y + 1.25);
    // Re-origin pink burst directly above Mochi
    const start = Math.max(0, this.particlePool.length - 16);
    for (let i = start; i < this.particlePool.length; i++) {
      this.particlePool[i].mesh.position.set(
        this.mochiPos.x + (Math.random() - 0.5) * 0.4,
        this.mochiPos.y + 1.1,
        this.mochiPos.z + (Math.random() - 0.5) * 0.4
      );
    }
  }

  public feedFish() {
    const world = this.currentWorld;
    if (!world?.valley) return;
    world.valley.triggerFishFeed(this.playerPos.x, this.playerPos.z);
    audio.playSplash();
    this.haptic(18);
    this.waveTimer = 1.2;
    this.spawnBurst('#ffd88a', 12, true, this.playerPos.y + 1.2);
  }

  public triggerHarvest() {
    audio.playHarvest();
    this.haptic(22);
    this.celebrateTimer = 1.4;
    this.mochiHappyTimer = 1.8;
    this.spawnBurst('#ffaa4c', 18, true, this.playerPos.y + 1.4);
  }

  public toggleRowboat(): boolean {
    const world = this.currentWorld;
    if (!world?.valley) return false;
    const rb = world.valley.rowboat;
    if (!this.ridingBoat) {
      this.ridingBoat = true;
      this.sittingOnBench = false;
      rb.active = true;
      this.boatSpeed = 0;
      this.airborne = false;
      this.playerVy = 0;
      audio.playSplash();
      this.haptic(22);
      return true;
    } else {
      this.ridingBoat = false;
      rb.active = false;
      this.boatSpeed = 0;
      // Place Jeetu safely on the nearest dry bank
      const bp = world.valley.riverCurve.getPointAt(rb.t);
      const bt = world.valley.riverCurve.getTangentAt(rb.t);
      const nx = -bt.z;
      const nz = bt.x;
      const nl = Math.hypot(nx, nz) || 1;
      const bankX = bp.x + (nx / nl) * 4.8;
      const bankZ = bp.z + (nz / nl) * 4.8;
      const g = sampleWorldGround(world.physics, bankX, bankZ, 0.5, 0, 0, 1.5);
      this.playerPos.set(bankX, g.groundY, bankZ);
      this.playerVel.set(0, 0, 0);
      audio.playFootstep('grass');
      this.haptic(14);
      return false;
    }
  }

  public toggleBenchSit(): boolean {
    const world = this.currentWorld;
    if (!world?.valley) return false;
    if (!this.sittingOnBench) {
      this.sittingOnBench = true;
      const seat = world.valley.benchSeat;
      this.playerPos.set(seat.x, seat.y, seat.z);
      this.playerYaw = seat.yaw;
      this.playerVel.set(0, 0, 0);
      this.airborne = false;
      this.haptic(12);
      return true;
    } else {
      this.sittingOnBench = false;
      const seat = world.valley.benchSeat;
      const ex = seat.x + Math.sin(seat.yaw) * 1.15;
      const ez = seat.z + Math.cos(seat.yaw) * 1.15;
      const g = sampleWorldGround(world.physics, ex, ez, 0.5, 0, 0, 1.5);
      this.playerPos.set(ex, g.groundY, ez);
      return false;
    }
  }

  public triggerJump() {
    if (this.titleMode || this.paused) return;
    if (this.sittingOnBench) {
      this.toggleBenchSit();
      return;
    }
    if (this.ridingBoat) {
      this.toggleRowboat();
      return;
    }
    if (!this.airborne || this.coyoteTimer > 0) {
      this.airborne = true;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.playerVy = 8.2;
      this.squashY = 1.24;
      this.haptic(12);
      this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 5, this.playerPos.y + 0.14);
    } else {
      this.jumpBufferTimer = 0.14;
    }
  }

  public updateCharacterStyle(style: CharacterStyle) {
    this.player.updateStyle(style);
  }

  public applyQuality(quality: SaveData['settings']['quality']) {
    if (this.isSoftwareGl) return;
    const dpr =
      quality === 'low'
        ? 1
        : quality === 'medium'
        ? Math.min(window.devicePixelRatio || 1, 1.4)
        : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.keyLight.castShadow = quality !== 'low';
    this.onResize();
  }

  public triggerInteract() {
    if (this.titleMode || this.paused) return;
    if (this.ridingBoat) {
      this.toggleRowboat();
      return;
    }
    if (this.sittingOnBench) {
      this.toggleBenchSit();
      return;
    }
    if (this.currentNearby) {
      this.callbacks.onInteract(
        this.currentNearby.id,
        this.currentNearby.kind,
        this.currentWorld?.interactables.find((i) => i.id === this.currentNearby!.id)?.meta
      );
    } else {
      this.triggerJump();
    }
  }

  private spawnDustPuff(x: number, z: number, count = 3, baseY = 0.14) {
    const mat = new THREE.MeshBasicMaterial({ color: '#fff4ec', transparent: true, opacity: 0.65 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.dustGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.4, baseY, z + (Math.random() - 0.5) * 0.4);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.4;
      this.particleGroup.add(m);
      this.particlePool.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 0.9 + Math.random() * 0.9, Math.sin(a) * spd),
        life: 0,
        maxLife: 0.38 + Math.random() * 0.18,
        gravity: 0.8,
      });
    }
  }

  public spawnBurst(colorHex: string, count = 24, atPlayer = true, height = 1.6) {
    const originX = atPlayer ? this.playerPos.x : 0;
    const originZ = atPlayer ? this.playerPos.z : 0;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(originX, height, originZ);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      const vel = new THREE.Vector3(Math.cos(a) * spd, 3.2 + Math.random() * 5.2, Math.sin(a) * spd);
      this.particleGroup.add(m);
      this.particlePool.push({ mesh: m, vel, life: 0, maxLife: 0.7 + Math.random() * 0.7, gravity: 9.5 });
    }
    this.screenShake = Math.min(0.28, this.screenShake + 0.08);
  }

  public spawnFireworks() {
    const palette = ['#ff85b3', '#ffd166', '#b88aff', '#7fdfff', '#9effbe'];
    for (let b = 0; b < 4; b++) {
      const cx = (Math.random() - 0.5) * 20;
      const cz = -6 - Math.random() * 12;
      const cy = 9 + Math.random() * 7;
      const mat = new THREE.MeshBasicMaterial({ color: palette[b % palette.length] });
      for (let i = 0; i < 22; i++) {
        const m = new THREE.Mesh(this.particleGeo, mat);
        m.position.set(cx, cy, cz);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 3 + Math.random() * 6.5;
        const vel = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 1.5,
          Math.sin(phi) * Math.sin(theta) * spd
        );
        this.particleGroup.add(m);
        this.particlePool.push({ mesh: m, vel, life: 0, maxLife: 1.0 + Math.random() * 0.8, gravity: 5.5 });
      }
    }
    this.celebrateTimer = 2.8;
    this.mochiHappyTimer = 3.2;
    this.screenShake = 0.22;
  }

  public celebrate() {
    this.celebrateTimer = 2.1;
    this.mochiHappyTimer = 2.6;
  }

  public triggerWave() {
    this.waveTimer = 1.9;
    this.mochiHappyTimer = 1.9;
    this.haptic(12);
  }

  // --- Grand Finale Birthday Celebration Controls ---
  public enterFinale() {
    if (this.finaleActive) return;
    this.savedValleyPos.copy(this.playerPos);
    this.finaleActive = true;
    this.ridingBoat = false;
    this.sittingOnBench = false;
    if (this.currentWorld) this.currentWorld.root.visible = false;
    if (this.questOverlay) this.questOverlay.group.visible = false;
    this.rainLines.visible = false;
    this.extraPetals.visible = false;
    this.callbacks.onNearbyChange(null);
    this.lastNearbyId = null;
    this.currentNearby = null;
    this.callbacks.onObjectiveScreenChange?.({
      active: false,
      label: '',
      x: 0,
      y: 0,
      angleDeg: 0,
      distance: 0,
      onScreen: false,
    });

    if (!this.finaleScene) {
      this.finaleScene = buildBirthdayFinaleScene(this.shadowTex);
      this.scene.add(this.finaleScene.root);
    }
    this.finaleScene.root.visible = true;
    this.finaleScene.resetFinale();
    this.finalePhase = 'arrival_walk';
    this.finaleSunsetTime = 0;
    this.finaleCamOverride = 'none';
    this.finaleCamTimer = 0;

    this.playerPos.set(0, this.finaleScene.sampleGroundY(0, 21.8), 21.8);
    this.playerYaw = Math.PI;
    this.prevYaw = Math.PI;
    this.playerVel.set(0, 0, 0);
    this.playerVy = 0;
    this.airborne = false;
    this.mochiPos.set(1.25, this.finaleScene.sampleGroundY(1.25, 22.8), 22.8);
    this.camYaw = 0;
    this.camPitch = 0.28;
    this.camDistance = 9.2;
    this.actualCamDist = 9.2;
    this.camera.position.set(0, 4.4, 29.5);
    this.camera.lookAt(0, 2.1, 6.0);
  }

  public exitFinale() {
    if (!this.finaleActive) return;
    this.finaleActive = false;
    this.finaleCamOverride = 'none';
    if (this.finaleScene) {
      this.finaleScene.root.visible = false;
    }
    if (this.currentWorld) this.currentWorld.root.visible = true;
    if (this.questOverlay) this.questOverlay.group.visible = !this.questCompleted;
    this.playerPos.copy(this.savedValleyPos);
    this.playerVel.set(0, 0, 0);
    this.mochiPos.set(this.savedValleyPos.x + 1.3, this.savedValleyPos.y, this.savedValleyPos.z + 1.1);
    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDistance = 12.6;
    this.actualCamDist = 12.6;
  }

  public replayFinale() {
    if (!this.finaleScene) return;
    this.finaleScene.resetFinale();
    this.finalePhase = 'arrival_walk';
    this.finaleSunsetTime = 0;
    this.finaleCamOverride = 'none';
    this.finaleCamTimer = 0;
    this.playerPos.set(0, this.finaleScene.sampleGroundY(0, 21.8), 21.8);
    this.playerYaw = Math.PI;
    this.playerVel.set(0, 0, 0);
    this.mochiPos.set(1.25, this.finaleScene.sampleGroundY(1.25, 22.8), 22.8);
    this.camYaw = 0;
    this.camPitch = 0.28;
    this.camDistance = 9.2;
  }

  public triggerFinaleSurprise() {
    if (!this.finaleScene || this.finalePhase !== 'arrival_walk') return;
    this.finalePhase = 'surprise';
    this.finaleScene.triggerSurprise();
    this.finaleCamOverride = 'arrival';
    this.finaleCamTimer = 2.6;
    this.celebrateTimer = 2.4;
    this.mochiHappyTimer = 3.0;
    this.screenShake = 0.16;
    this.haptic(30);
    this.callbacks.onFinaleSurprise?.();
  }

  public setFinaleGuestMode(mode: FinaleGuestMode) {
    this.finaleScene?.setGuestMode(mode);
  }

  public startFinaleCakeStep(phase: 'invite' | 'song' | 'blow' | 'swipe') {
    this.finalePhase = phase;
    if (phase === 'song' || phase === 'blow' || phase === 'swipe') {
      this.finaleCamOverride = 'cake';
      this.finaleCamTimer = 999;
      // Gently position Jeetu right in front of the cake
      this.playerPos.set(0, 0, 3.1);
      this.playerYaw = Math.PI;
      this.playerVel.set(0, 0, 0);
      this.mochiPos.set(1.5, 0, 3.4);
    }
    if (phase === 'song') {
      this.finaleScene?.setGuestMode('clapping');
    }
  }

  public blowFinaleCandles() {
    this.finaleScene?.blowCandles();
    this.waveTimer = 1.0;
    this.haptic(18);
  }

  public cutFinaleCake() {
    if (!this.finaleScene) return;
    this.finalePhase = 'celebrate';
    this.finaleScene.cutCake();
    this.finaleScene.setGuestMode('dancing');
    this.finaleScene.startFireworks();
    this.finaleCamOverride = 'fireworks';
    this.finaleCamTimer = 5.6;
    this.celebrateTimer = 3.2;
    this.mochiHappyTimer = 3.5;
    this.screenShake = 0.2;
    this.haptic(35);
  }

  public releaseFinaleCamera() {
    this.finaleCamOverride = 'none';
  }

  public goToMuseum() {
    if (!this.finaleScene) return;
    this.finaleCamOverride = 'none';
    const [mx, my, mz] = this.finaleScene.museumDoorPos;
    this.playerPos.set(mx + 1.8, my + 0.11, mz);
    this.playerYaw = Math.PI * 0.5;
    this.playerVel.set(0, 0, 0);
    this.mochiPos.set(mx + 0.8, my + 0.11, mz + 1.1);
    this.camYaw = -Math.PI * 0.5;
    this.camPitch = 0.24;
    this.camDistance = 9.4;
  }

  public goToMeadow() {
    if (!this.finaleScene) return;
    this.finaleCamOverride = 'none';
    const [bx, by, bz] = this.finaleScene.meadowCenterPos;
    this.playerPos.set(bx, by, bz);
    this.playerYaw = Math.PI;
    this.playerVel.set(0, 0, 0);
    this.mochiPos.set(bx + 1.3, by, bz + 0.8);
    this.camYaw = 0;
    this.camPitch = 0.3;
    this.camDistance = 10.6;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code) && !this.titleMode && !this.paused) {
      if (code === 'KeyE' || code === 'Space') this.triggerInteract();
      if (code === 'KeyJ') this.triggerJump();
      if (code === 'KeyV' || code === 'KeyH') this.triggerWave();
      if (code === 'KeyP') this.petMochi();
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.joystick.x = 0;
    this.joystick.y = 0;
    this.pointerDragging = false;
    this.activeTouches.clear();
    this.lastPinchDist = null;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.titleMode || this.paused) return;
    e.preventDefault();
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.0085, 5.5, 20.0);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.titleMode || this.paused) return;
    this.inspectPreset = 'play';
    if (e.pointerType === 'touch') {
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouches.size === 2) {
        const pts = Array.from(this.activeTouches.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        return;
      }
    }
    this.pointerDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.titleMode || this.paused) return;
    if (e.pointerType === 'touch' && this.activeTouches.has(e.pointerId)) {
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouches.size === 2) {
        const pts = Array.from(this.activeTouches.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.lastPinchDist !== null) {
          this.camDistance = THREE.MathUtils.clamp(
            this.camDistance - (dist - this.lastPinchDist) * 0.04,
            5.5,
            20.0
          );
        }
        this.lastPinchDist = dist;
        return;
      }
    }
    if (!this.pointerDragging) return;
    const sens = this.saveRef.current.settings.cameraSensitivity;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.006 * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004 * sens, 0.14, 0.96);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeTouches.has(e.pointerId)) {
      this.activeTouches.delete(e.pointerId);
      if (this.activeTouches.size < 2) this.lastPinchDist = null;
    }
    // Tap-to-interact with floating portraits, guests, gifts, or photo wall
    if (
      this.finaleActive &&
      this.finaleScene &&
      !this.paused &&
      Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) < 10
    ) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndcPointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.ndcPointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      this.raycaster.setFromCamera(this.ndcPointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.finaleScene.interactiveObjects, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (cur.userData?.finaleInteract === 'exhibit' && cur.userData?.exhibitId) {
            this.callbacks.onFinaleExhibitTap?.(String(cur.userData.exhibitId));
            this.haptic(14);
            break;
          }
          if (this.finalePhase === 'celebrate' && cur.userData?.finaleInteract === 'guest' && cur.userData?.guestId) {
            this.callbacks.onFinaleGuestTap?.(String(cur.userData.guestId));
            this.haptic(14);
            break;
          }
          if (cur.userData?.finaleInteract === 'gifts') {
            this.callbacks.onFinaleGiftsTap?.();
            this.haptic(14);
            break;
          }
          cur = cur.parent;
        }
        if (cur) break;
      }
    }
    this.pointerDragging = false;
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.rendererStatus = 'context_lost';
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.recordError('WebGL context lost — waiting for GPU restore.');
    this.callbacks.onContextLostChange?.(true);
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.rendererStatus = this.composerActive ? 'ok' : 'fallback';
    this.callbacks.onContextLostChange?.(false);
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch (err) {
      this.recordError(`Recompile warning after context restore: ${String(err)}`);
    }
    this.lastFrameMs = performance.now();
    this.loop();
  };

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  };

  private onWindowError = (e: ErrorEvent) => {
    this.recordError(`JS Error: ${e.message}`);
  };

  private onUnhandledRejection = (e: PromiseRejectionEvent) => {
    this.recordError(`Unhandled Promise: ${String(e.reason)}`);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('error', this.onWindowError);
    window.addEventListener('unhandledrejection', this.onUnhandledRejection);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || this.contextLost) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private loop = () => {
    if (this.disposed || this.contextLost) return;
    const now = performance.now();
    const rawDeltaMs = Math.max(0.5, now - this.lastFrameMs);
    const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
    this.lastFrameMs = now;
    this.elapsedTime += dt;

    // Live FPS calculation
    this.fpsSamples += 1;
    this.fpsAccumMs += rawDeltaMs;
    if (this.fpsAccumMs >= 500) {
      this.currentFps = Math.round((this.fpsSamples * 1000) / this.fpsAccumMs);
      this.fpsSamples = 0;
      this.fpsAccumMs = 0;
    }

    const t0 = performance.now();
    try {
      this.step(dt);
      if (this.composer && this.composerActive) {
        try {
          this.composer.render();
        } catch (compErr) {
          this.composerActive = false;
          this.rendererStatus = 'fallback';
          this.recordError(`EffectComposer render failed, using direct render: ${String(compErr)}`);
          this.renderer.render(this.scene, this.camera);
        }
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch (err) {
      this.recordError(`Frame render error: ${String(err)}`);
    }
    this.lastFrameDurationMs = performance.now() - t0;

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private applyInspectionCamera(): boolean {
    if (this.inspectPreset === 'play') return false;
    if (this.inspectPreset === 'overview') {
      this.camera.position.set(-22, 19, 34);
      this.camera.lookAt(0, 1, -2);
      return true;
    }
    if (this.inspectPreset === 'tree') {
      this.camera.position.set(5.5, 4.4, 7.6);
      this.camera.lookAt(0, 3.6, -2.5);
      return true;
    }
    if (this.inspectPreset === 'pond') {
      this.camera.position.set(-5.2, 4.8, 12.8);
      this.camera.lookAt(-10.5, 0.3, 5.2);
      return true;
    }
    if (this.inspectPreset === 'cliff') {
      this.camera.position.set(28, -5.5, 32);
      this.camera.lookAt(0, -4.5, 0);
      return true;
    }
    return false;
  }

  // Analytical ray-vs-vertical-cylinder + terrain height check so camera NEVER clips inside buildings, walls, roofs, or hills!
  private computeSafeCameraDistance(world: BuiltWorld, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number): number {
    let bestT = maxDist;
    const horizLenSq = dx * dx + dz * dz;
    if (horizLenSq > 0.0001) {
      for (const col of world.colliders) {
        // Ignore tiny ground props (small bushes, pebbles, signposts) so camera stays steady
        if (col.radius < 0.78) continue;
        // Pad radius slightly so camera near plane (0.5m) never pokes inside a wall
        const padR = col.radius + 0.56;
        const heightLimit = col.radius >= 1.5 ? 6.8 : 4.8;
        const fx = ox - col.x;
        const fz = oz - col.z;
        // Skip only if ray origin itself sits strictly inside the cylinder
        if (fx * fx + fz * fz < padR * padR) continue;
        const b = 2 * (fx * dx + fz * dz);
        const c = fx * fx + fz * fz - padR * padR;
        const disc = b * b - 4 * horizLenSq * c;
        if (disc <= 0) continue;
        const tHit = (-b - Math.sqrt(disc)) / (2 * horizLenSq);
        if (tHit > 0.1 && tHit < bestT) {
          const hitY = oy + dy * tHit;
          const baseGround = world.physics.terrainHeight ? world.physics.terrainHeight(col.x, col.z) : 0;
          if (hitY <= baseGround + heightLimit) {
            bestT = Math.max(2.35, tHit - 0.18);
          }
        }
      }
    }
    return bestT;
  }

  private updateDayNightAndWeather(dt: number, world: BuiltWorld) {
    const cfg = WORLDS[this.currentWorldId];
    // Compute target lighting mood based on selected TimeOfDay
    let targetNight = 0;
    let exposure = 0.84;
    let keyInt = Math.min(1.65, cfg.keyIntensity * 0.72);
    let hemiInt = Math.min(0.48, cfg.hemiIntensity * 0.44);
    let sunAngle = 0.65;

    if (this.timeOfDay === 'morning') {
      targetNight = 0.12;
      this.skyTargetColor.set('#f5cfb8');
      this.fogTargetColor.set('#edd8cb');
      this.hemiSkyTarget.set('#b8d8ff');
      this.hemiGndTarget.set('#6a7b58');
      this.keyTargetColor.set('#ffd2a6');
      keyInt = 1.48;
      hemiInt = 0.46;
      exposure = 0.86;
      sunAngle = 0.35;
    } else if (this.timeOfDay === 'afternoon') {
      targetNight = cfg.isNight ? 0.85 : 0;
      this.skyTargetColor.set(cfg.skyBottom);
      this.fogTargetColor.set(cfg.fogColor);
      this.hemiSkyTarget.set(cfg.hemiSky);
      this.hemiGndTarget.set(cfg.hemiGround);
      this.keyTargetColor.set(cfg.keyColor);
      exposure = 0.84;
      sunAngle = 0.65;
    } else if (this.timeOfDay === 'sunset') {
      targetNight = 0.56;
      this.skyTargetColor.set('#e89476');
      this.fogTargetColor.set('#c9857d');
      this.hemiSkyTarget.set('#e6a89c');
      this.hemiGndTarget.set('#4f464e');
      this.keyTargetColor.set('#ff9960');
      keyInt = 1.32;
      hemiInt = 0.38;
      exposure = 0.8;
      sunAngle = 1.25;
    } else if (this.timeOfDay === 'night') {
      targetNight = 1.0;
      this.skyTargetColor.set('#1a2342');
      this.fogTargetColor.set('#222c4f');
      this.hemiSkyTarget.set('#4a629c');
      this.hemiGndTarget.set('#1e2638');
      this.keyTargetColor.set('#b8ccff');
      keyInt = 0.65;
      hemiInt = 0.3;
      exposure = 0.78;
      sunAngle = 2.1;
    } else {
      // 'auto' gentle valley cycle
      const cyc = (Math.sin(this.elapsedTime * 0.04) + 1) * 0.5; // 0..1
      targetNight = cyc;
      this.skyTargetColor.set(cfg.skyBottom).lerp(new THREE.Color('#1d284a'), cyc * 0.85);
      this.fogTargetColor.set(cfg.fogColor).lerp(new THREE.Color('#253052'), cyc * 0.85);
      this.hemiSkyTarget.set(cfg.hemiSky).lerp(new THREE.Color('#4f69a8'), cyc);
      this.hemiGndTarget.set(cfg.hemiGround).lerp(new THREE.Color('#1e2638'), cyc);
      this.keyTargetColor.set('#ffe4b8').lerp(new THREE.Color('#ffb078'), Math.sin(cyc * Math.PI) * 0.8).lerp(new THREE.Color('#b8ccff'), cyc * 0.8);
      keyInt = THREE.MathUtils.lerp(1.55, 0.7, cyc);
      hemiInt = THREE.MathUtils.lerp(0.46, 0.3, cyc);
      exposure = THREE.MathUtils.lerp(0.84, 0.78, cyc);
      sunAngle = 0.5 + cyc * 1.5;
    }

    // Subtle overcast dim during rain weather
    if (this.weather === 'rain') {
      this.skyTargetColor.lerp(new THREE.Color('#6f829c'), 0.45);
      this.fogTargetColor.lerp(new THREE.Color('#7a8da6'), 0.45);
      keyInt *= 0.68;
    }

    const blend = 1 - Math.exp(-2.8 * dt);
    this.nightFactor = THREE.MathUtils.lerp(this.nightFactor, targetNight, blend);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this.skyTargetColor, blend);
      this._curBgColor.copy(this.scene.background);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.lerp(this.fogTargetColor, blend);
      this.scene.fog.near = this.weather === 'rain' ? 38 : 68;
      this.scene.fog.far = this.weather === 'rain' ? 145 : 195;
    }
    this.hemiLight.color.lerp(this.hemiSkyTarget, blend);
    this.hemiLight.groundColor.lerp(this.hemiGndTarget, blend);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, hemiInt, blend);
    this.keyLight.color.lerp(this.keyTargetColor, blend);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, keyInt, blend);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(this.renderer.toneMappingExposure, exposure, blend);
    world.valley?.setNightFactor(this.nightFactor);

    // Subtle sky dome tint shift for sunset/night consistency
    const skyMat = world.skyMesh.material as THREE.MeshBasicMaterial;
    if (skyMat && skyMat.color) {
      if (this.timeOfDay === 'night') skyMat.color.lerp(new THREE.Color('#303f70'), blend);
      else if (this.timeOfDay === 'sunset') skyMat.color.lerp(new THREE.Color('#ffb899'), blend);
      else if (this.timeOfDay === 'morning') skyMat.color.lerp(new THREE.Color('#ffede0'), blend);
      else if (this.weather === 'rain') skyMat.color.lerp(new THREE.Color('#a8bad0'), blend);
      else skyMat.color.lerp(new THREE.Color('#ffffff'), blend);
    }

    // Shift shadow sun angle gently
    const baseKey = cfg.keyPos;
    const sunX = baseKey[0] * Math.cos(sunAngle * 0.45);
    const sunZ = baseKey[2] + Math.sin(sunAngle * 0.45) * 14;
    this.keyLight.target.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.keyLight.position.set(
      this.playerPos.x + sunX,
      Math.max(18, baseKey[1] * (1 - this.nightFactor * 0.25)),
      this.playerPos.z + sunZ
    );

    // Update rain streaks falling around player
    if (this.rainLines.visible) {
      this.rainLines.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const attr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i += 2) {
        let y0 = attr.getY(i) - dt * 26;
        if (y0 < -2) y0 += 24;
        attr.setY(i, y0);
        attr.setY(i + 1, y0 - 1.15);
      }
      attr.needsUpdate = true;
    }

    // Update denser drifting blossom petals around player
    if (this.extraPetals.visible) {
      this.extraPetals.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const attr = this.extraPetals.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * 1.45;
        let x = attr.getX(i) + Math.sin(this.elapsedTime * 1.2 + i) * dt * 0.9;
        if (y < -1) y += 19;
        if (x > 21) x = -21;
        if (x < -21) x = 21;
        attr.setY(i, y);
        attr.setX(i, x);
      }
      attr.needsUpdate = true;
    }
  }

  private stepFinale(dt: number) {
    const fs = this.finaleScene;
    if (!fs) return;
    this.finaleSunsetTime += dt;
    // Slowly transition from golden sunset -> starry night over ~60 seconds
    const sunsetProgress = Math.min(1, this.finaleSunsetTime / 60);
    const l = fs.tick(dt, this.elapsedTime, this.playerPos, sunsetProgress);

    if (this.scene.background instanceof THREE.Color) this.scene.background.copy(l.skyColor);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(l.fogColor);
      this.scene.fog.near = 42;
      this.scene.fog.far = 148;
    }
    this.hemiLight.color.copy(l.hemiSky);
    this.hemiLight.groundColor.copy(l.hemiGnd);
    this.hemiLight.intensity = l.hemiInt;
    this.keyLight.color.copy(l.keyColor);
    this.keyLight.intensity = l.keyInt;
    this.renderer.toneMappingExposure = l.exposure;

    if (this.celebrateTimer > 0) this.celebrateTimer -= dt;
    if (this.waveTimer > 0) this.waveTimer -= dt;
    if (this.mochiHappyTimer > 0) this.mochiHappyTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    if (!this.paused) {
      if (this.keys.has('KeyQ') || this.cameraTurnDir > 0) this.camYaw += dt * 1.9;
      if (this.keys.has('KeyC') || this.cameraTurnDir < 0) this.camYaw -= dt * 1.9;
    }

    let inX = 0;
    let inZ = 0;
    if (!this.paused && this.finaleCamOverride === 'none') {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
      inX += this.joystick.x;
      inZ -= this.joystick.y;
    }

    const inputMag = Math.min(1, Math.hypot(inX, inZ));
    const running = this.runToggled || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = running ? 9.5 : 6.0;
    this._forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    this._right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    this._move.set(0, 0, 0);
    if (inputMag > 0.05) {
      this._move
        .addScaledVector(this._forward, inZ)
        .addScaledVector(this._right, inX)
        .normalize()
        .multiplyScalar(maxSpeed * inputMag);
    }

    this.playerVel.lerp(this._move, 1 - Math.exp(-10 * dt));
    let nx = this.playerPos.x + this.playerVel.x * dt;
    let nz = this.playerPos.z + this.playerVel.z * dt;

    // Keep player safely inside river bridge, birthday meadow, connecting walkway, or Memory Museum
    const clamped = fs.clampWalkable(nx, nz);
    nx = clamped.x;
    nz = clamped.z;

    for (const col of fs.colliders) {
      const dx = nx - col.x;
      const dz = nz - col.z;
      const dist = Math.hypot(dx, dz);
      const minD = col.radius + 0.48;
      if (dist > 0.0001 && dist < minD) {
        nx = col.x + (dx / dist) * minD;
        nz = col.z + (dz / dist) * minD;
      }
    }

    this.playerPos.x = nx;
    this.playerPos.z = nz;
    const gY = fs.sampleGroundY(nx, nz);
    this.playerPos.y = THREE.MathUtils.lerp(this.playerPos.y, gY, 1 - Math.exp(-16 * dt));
    const speed = Math.hypot(this.playerVel.x, this.playerVel.z);

    if (speed > 0.3) {
      const targetYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));
    }
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerYaw;
    this.player.animate(
      dt,
      speed,
      this.elapsedTime,
      this.celebrateTimer > 0,
      false,
      0,
      0,
      1.0,
      this.waveTimer > 0,
      0,
      false
    );

    // Mochi follows happily beside Jeetu
    const mdx = this.playerPos.x - this.mochiPos.x;
    const mdz = this.playerPos.z - this.mochiPos.z;
    const mDist = Math.hypot(mdx, mdz);
    let hopping = false;
    if (mDist > 2.2) {
      hopping = true;
      const fr = Math.min(7.8, (mDist - 1.5) * 2.2);
      this.mochiPos.x += (mdx / mDist) * fr * dt;
      this.mochiPos.z += (mdz / mDist) * fr * dt;
      this.mochi.group.rotation.y = Math.atan2(mdx, mdz);
    }
    this.mochiPos.y = THREE.MathUtils.lerp(
      this.mochiPos.y,
      fs.sampleGroundY(this.mochiPos.x, this.mochiPos.z),
      1 - Math.exp(-12 * dt)
    );
    this.mochi.group.position.copy(this.mochiPos);
    this.mochi.animate(dt, hopping, this.elapsedTime, this.mochiHappyTimer > 0);

    // Trigger ARRIVAL surprise when walking through the Flower Arch!
    if (this.finalePhase === 'arrival_walk' && this.playerPos.z <= 11.2 && this.playerPos.x < 12.0) {
      this.triggerFinaleSurprise();
    }

    // Detect nearest floating 3D portrait inside the Memory Museum (for per-photo music!)
    const nearest = fs.getNearestExhibit(this.playerPos.x, this.playerPos.z);
    const nextExId = nearest?.id ?? null;
    if (nextExId !== this.lastExhibitId) {
      this.lastExhibitId = nextExId;
      this.callbacks.onFinaleExhibitChange?.(nextExId);
    }

    // Gentle scenic framing while on Title Screen showing the glowing meadow & museum
    if (this.titleMode) {
      const sway = Math.sin(this.elapsedTime * 0.2);
      this.camera.position.set(10.0 + sway * 5.5, 9.8, 22.0);
      this.camera.lookAt(8.5, 2.2, -1.5);
      return;
    }

    // Smooth camera choreography (arrival reveal, cake close-up, fireworks pan, or free orbit)
    if (this.finaleCamOverride !== 'none') {
      this.finaleCamTimer -= dt;
      if (this.finaleCamOverride === 'arrival') {
        this.finaleDesiredCam.set(0, 6.2, 17.5);
        this.finaleLookTarget.set(0, 2.5, -2.5);
      } else if (this.finaleCamOverride === 'cake') {
        this.finaleDesiredCam.set(0, 4.1, 6.6);
        this.finaleLookTarget.set(0, 2.25, -0.5);
      } else if (this.finaleCamOverride === 'fireworks') {
        this.finaleDesiredCam.set(Math.sin(this.elapsedTime * 0.35) * 4.5, 5.2, 16.2);
        this.finaleLookTarget.set(0, 11.5, -14.0);
        if (this.finaleCamTimer <= 0) {
          this.finaleCamOverride = 'none';
        }
      }
      this.camera.position.lerp(this.finaleDesiredCam, 1 - Math.exp(-3.2 * dt));
      this.camera.lookAt(this.finaleLookTarget);
    } else {
      this.camTargetPos.set(this.playerPos.x, 1.85 + this.playerPos.y * 0.5, this.playerPos.z);
      const horiz = Math.cos(this.camPitch) * this.camDistance;
      const vert = Math.sin(this.camPitch) * this.camDistance + 1.3;
      this.finaleDesiredCam.set(
        this.camTargetPos.x + Math.sin(this.camYaw) * horiz,
        Math.max(1.2, this.camTargetPos.y + vert),
        this.camTargetPos.z + Math.cos(this.camYaw) * horiz
      );
      this.camera.position.lerp(this.finaleDesiredCam, 1 - Math.exp(-8.0 * dt));
      this.camera.lookAt(this.camTargetPos);
    }
  }

  private step(dt: number) {
    if (this.finaleActive && this.finaleScene) {
      this.stepFinale(dt);
      return;
    }

    const world = this.currentWorld;
    if (!world) return;

    world.tick(dt, this.elapsedTime, this.saveRef.current, this.playerPos.x, this.playerPos.z, this.waveTimer > 0);
    this.updateDayNightAndWeather(dt, world);

    if (this.celebrateTimer > 0) this.celebrateTimer -= dt;
    if (this.waveTimer > 0) this.waveTimer -= dt;
    if (this.mochiHappyTimer > 0) this.mochiHappyTimer -= dt;
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    this.accentPool.intensity = 2.8 + Math.sin(this.elapsedTime * 1.8) * 0.45;

    // Spatial ambience mixing (river flow proximity, kids giggling, rain, night crickets!)
    if (world.valley && !this.titleMode) {
      const rDist = world.valley.distToRiver(this.playerPos.x, this.playerPos.z);
      const riverProx = THREE.MathUtils.clamp(1 - (rDist - 3.0) / 18.0, 0, 1);
      const kDist = Math.hypot(this.playerPos.x - world.valley.kidsCenter.x, this.playerPos.z - world.valley.kidsCenter.z);
      const kidsProx = THREE.MathUtils.clamp(1 - kDist / 20.0, 0, 1);
      audio.updateAmbience(dt, riverProx, kidsProx, this.weather === 'rain', this.nightFactor > 0.55);
    }

    // Gentle idle breathing + wave back for all friendly NPCs in the active world
    world.root.traverse((obj) => {
      if (obj.userData?.isFriendlyNpc && typeof obj.userData.animateNpc === 'function') {
        const dx = this.playerPos.x - obj.position.x;
        const dz = this.playerPos.z - obj.position.z;
        const d = Math.hypot(dx, dz);
        const near = d < 6.8;
        const waveBack = (near && this.waveTimer > 0) || d < 3.4;
        const lookYaw = near ? Math.atan2(dx, dz) : undefined;
        obj.userData.animateNpc(this.elapsedTime, waveBack, lookYaw);
      }
    });

    if (this.applyInspectionCamera()) {
      this.player.animate(dt, 0, this.elapsedTime, false, false, 0, 0, 1, this.waveTimer > 0, 0, false);
      this.mochi.animate(dt, false, this.elapsedTime, false);
    } else if (this.titleMode) {
      if (this.currentWorldId === 'welcome_garden') {
        const sway = Math.sin(this.elapsedTime * 0.22);
        this.camera.position.set(-4.2 + sway * 3.8, 11.4 + Math.cos(this.elapsedTime * 0.17) * 0.7, 22.8 - Math.abs(sway) * 1.4);
        this.camera.lookAt(0.8, 2.5, -2.4);
      } else {
        const orbitA = this.elapsedTime * 0.14 + 0.55;
        this.camera.position.set(Math.sin(orbitA) * 23, 12.2, Math.cos(orbitA) * 23);
        this.camera.lookAt(0, 2.2, -1.5);
      }
      this.player.animate(dt, 0, this.elapsedTime, false, false, 0, 0, 1, false, 0, false);
      this.mochi.animate(dt, false, this.elapsedTime, false);
    } else {
      if (!this.paused) {
        if (this.keys.has('KeyQ') || this.cameraTurnDir > 0) this.camYaw += dt * 1.9;
        if (this.keys.has('KeyC') || this.cameraTurnDir < 0) this.camYaw -= dt * 1.9;
      }

      let inX = 0;
      let inZ = 0;
      if (!this.paused && !this.photoMode) {
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
        inX += this.joystick.x;
        inZ -= this.joystick.y;
      }

      const inputMag = Math.min(1, Math.hypot(inX, inZ));
      const running = this.runToggled || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      let speed = 0;

      // Special Mode 1: Gliding down the winding river in the wooden rowboat!
      if (this.ridingBoat && world.valley) {
        const rb = world.valley.rowboat;
        const thrust = inZ;
        this.boatSpeed = THREE.MathUtils.lerp(this.boatSpeed, thrust * 0.085, 1 - Math.exp(-3.5 * dt));
        rb.t = THREE.MathUtils.clamp(rb.t + this.boatSpeed * dt, 0.14, 0.88);
        const bp = world.valley.riverCurve.getPointAt(rb.t);
        const bt = world.valley.riverCurve.getTangentAt(rb.t);
        rb.yaw = Math.atan2(bt.x, bt.z);
        rb.group.position.set(bp.x, -0.10 + Math.sin(this.elapsedTime * 2.2) * 0.04, bp.z);
        rb.group.rotation.set(0, rb.yaw, Math.sin(this.elapsedTime * 1.6) * 0.03);
        this.playerPos.set(bp.x, 0.16 + Math.sin(this.elapsedTime * 2.2) * 0.04, bp.z);
        this.playerYaw = rb.yaw;
        this.player.group.position.copy(this.playerPos);
        this.player.group.rotation.y = this.playerYaw;
        this.player.animate(dt, 0, this.elapsedTime, false, false, 0, 0, 1, this.waveTimer > 0, 0, false);
        // Mochi happily rides beside the bow!
        this.mochiPos.set(bp.x + bt.x * 1.15, 0.34, bp.z + bt.z * 1.15);
        this.mochi.group.position.copy(this.mochiPos);
        this.mochi.group.rotation.y = rb.yaw;
        this.mochi.animate(dt, false, this.elapsedTime, true);
      } else if (this.sittingOnBench && world.valley) {
        // Special Mode 2: Resting on the village garden bench (moving stands Jeetu up!)
        if (inputMag > 0.25) {
          this.toggleBenchSit();
        } else {
          this.player.group.position.copy(this.playerPos);
          this.player.group.rotation.y = this.playerYaw;
          this.player.animate(dt, 0, this.elapsedTime, false, false, 0, 0, 0.94, this.waveTimer > 0, 0, false);
          this.mochi.animate(dt, false, this.elapsedTime, this.mochiHappyTimer > 0);
        }
      } else {
        const maxSpeed = running ? 10.2 : 6.4;

        this._forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
        this._right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
        this._move.set(0, 0, 0);
        if (inputMag > 0.05) {
          this._move.addScaledVector(this._forward, inZ).addScaledVector(this._right, inX).normalize().multiplyScalar(maxSpeed * inputMag);
        }

        const accel = 1 - Math.exp(-(this.airborne ? 5.5 : 11.5) * dt);
        this.playerVel.lerp(this._move, accel);
        const nextX = this.playerPos.x + this.playerVel.x * dt;
        const nextZ = this.playerPos.z + this.playerVel.z * dt;

        // Resolve island boundary, bridge guardrail clamping, pond water blockers & colliders
        const resolved = resolveWorldPosition(
          world.physics,
          world.colliders,
          world.islandRadius,
          nextX,
          nextZ,
          this.playerPos.y,
          0.52
        );
        this.playerPos.x = resolved.x;
        this.playerPos.z = resolved.z;

        speed = Math.hypot(this.playerVel.x, this.playerVel.z);
        const moveDirX = speed > 0.15 ? this.playerVel.x / speed : Math.sin(this.playerYaw);
        const moveDirZ = speed > 0.15 ? this.playerVel.z / speed : Math.cos(this.playerYaw);

        // Sample exact ground height & slope (supports stairs, curved/arched bridges, wooden piers, raised plazas)
        const ground = sampleWorldGround(
          world.physics,
          this.playerPos.x,
          this.playerPos.z,
          this.playerPos.y,
          moveDirX,
          moveDirZ,
          1.1
        );
        this.currentSlope = ground.slope;
        this.isClimbing = ground.isStair || (ground.isBridge && Math.abs(ground.slope) > 0.09);

        if (this.airborne) {
          this.playerVy -= 21.0 * dt;
          this.playerPos.y += this.playerVy * dt;
          if (this.playerPos.y <= ground.groundY) {
            this.playerPos.y = ground.groundY;
            this.playerVy = 0;
            this.airborne = false;
            this.squashY = 0.78;
            this.coyoteTimer = 0.14;
            audio.playFootstep(ground.isBridge ? 'wood' : ground.isStair ? 'stone' : 'grass');
            this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 6, this.playerPos.y + 0.14);
          }
        } else {
          const diffY = ground.groundY - this.playerPos.y;
          if (diffY < -0.75) {
            this.airborne = true;
            this.playerVy = 0;
          } else {
            this.playerPos.y = THREE.MathUtils.lerp(this.playerPos.y, ground.groundY, 1 - Math.exp(-18 * dt));
            this.coyoteTimer = 0.14;
          }
        }

        // Execute buffered jump cleanly on landing
        if (this.jumpBufferTimer > 0 && !this.airborne) {
          this.jumpBufferTimer = 0;
          this.coyoteTimer = 0;
          this.airborne = true;
          this.playerVy = 8.2;
          this.squashY = 1.24;
          this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 5, this.playerPos.y + 0.14);
        }

        this.squashY = THREE.MathUtils.lerp(this.squashY, 1.0, 1 - Math.exp(-12 * dt));

        const shadowDrop = Math.max(0, this.playerPos.y - ground.groundY);
        this.player.shadow.position.y = -shadowDrop + 0.025;
        this.player.shadow.scale.setScalar(Math.max(0.55, 1 - shadowDrop * 0.14));

        if (speed > 0.3) {
          const targetYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
          let diff = targetYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * (1 - Math.exp(-12 * dt));
        }
        let yawDelta = this.playerYaw - this.prevYaw;
        while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
        while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
        const turnRate = yawDelta / dt;
        this.prevYaw = this.playerYaw;

        if (!this.airborne && speed > 1.2) {
          this.footstepTimer -= dt;
          if (this.footstepTimer <= 0) {
            this.footstepTimer = speed > 7.5 ? 0.28 : 0.42;
            const nearRiverShallow = world.valley && world.valley.distToRiver(this.playerPos.x, this.playerPos.z) < 4.2 && !ground.isBridge;
            audio.playFootstep(
              nearRiverShallow ? 'splash' : ground.isBridge ? 'wood' : ground.isStair ? 'stone' : 'grass'
            );
          }
        }
        if (!this.airborne && speed > 5.2) {
          this.stepDustTimer -= dt;
          if (this.stepDustTimer <= 0) {
            this.stepDustTimer = 0.2;
            this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 2, this.playerPos.y + 0.14);
          }
        }

        this.player.group.position.copy(this.playerPos);
        this.player.group.rotation.y = this.playerYaw;
        this.player.animate(
          dt,
          speed,
          this.elapsedTime,
          this.celebrateTimer > 0,
          this.airborne,
          this.playerVy,
          turnRate,
          this.squashY,
          this.waveTimer > 0,
          this.currentSlope,
          this.isClimbing
        );

        const mdx = this.playerPos.x - this.mochiPos.x;
        const mdz = this.playerPos.z - this.mochiPos.z;
        const mDist = Math.hypot(mdx, mdz);
        let hopping = false;
        if (mDist > 2.35) {
          hopping = true;
          const followRate = Math.min(8.4, (mDist - 1.6) * 2.25);
          this.mochiPos.x += (mdx / mDist) * followRate * dt;
          this.mochiPos.z += (mdz / mDist) * followRate * dt;
          this.mochi.group.rotation.y = Math.atan2(mdx, mdz);
        } else if (mDist < 1.25 && mDist > 0.01) {
          this.mochiPos.x -= (mdx / mDist) * 1.4 * dt;
          this.mochiPos.z -= (mdz / mDist) * 1.4 * dt;
        }
        const mochiGround = sampleWorldGround(world.physics, this.mochiPos.x, this.mochiPos.z, this.mochiPos.y, 0, 0, 1.5);
        this.mochiPos.y = THREE.MathUtils.lerp(this.mochiPos.y, mochiGround.groundY, 1 - Math.exp(-12 * dt));
        this.mochi.group.position.copy(this.mochiPos);
        this.mochi.animate(dt, hopping, this.elapsedTime, this.mochiHappyTimer > 0);
      }

      const targetFov = running && speed > 5 ? 52 : 48;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-6 * dt));
        this.camera.updateProjectionMatrix();
      }

      // Compute ray from Jeetu's chest/head to ideal orbit camera position, with anti-clipping!
      this.camTargetPos.set(this.playerPos.x, 1.55 + this.playerPos.y * 0.55, this.playerPos.z);
      const rawHoriz = Math.cos(this.camPitch) * this.camDistance;
      const rawVert = Math.sin(this.camPitch) * this.camDistance + 1.45;
      const dirLen = Math.hypot(rawHoriz, rawVert) || 1;
      const dirX = (Math.sin(this.camYaw) * rawHoriz) / dirLen;
      const dirY = rawVert / dirLen;
      const dirZ = (Math.cos(this.camYaw) * rawHoriz) / dirLen;

      const safeDist = this.computeSafeCameraDistance(
        world,
        this.camTargetPos.x,
        this.camTargetPos.y,
        this.camTargetPos.z,
        dirX,
        dirY,
        dirZ,
        dirLen
      );
      // Fast pull-in so walls NEVER show inside camera; gentle ease-out when clear!
      const distLerp = safeDist < this.actualCamDist ? 1 - Math.exp(-22 * dt) : 1 - Math.exp(-5.5 * dt);
      this.actualCamDist = THREE.MathUtils.lerp(this.actualCamDist, safeDist, distLerp);

      this.camDesiredPos.set(
        this.camTargetPos.x + dirX * this.actualCamDist,
        this.camTargetPos.y + dirY * this.actualCamDist,
        this.camTargetPos.z + dirZ * this.actualCamDist
      );

      // Keep camera safely above hills/terrain along the sightline (never underground!)
      if (world.physics.terrainHeight) {
        for (const frac of [0.35, 0.65, 1.0]) {
          const sx = THREE.MathUtils.lerp(this.camTargetPos.x, this.camDesiredPos.x, frac);
          const sz = THREE.MathUtils.lerp(this.camTargetPos.z, this.camDesiredPos.z, frac);
          const minCamY = world.physics.terrainHeight(sx, sz) + 0.95;
          if (frac === 1.0 && this.camDesiredPos.y < minCamY) {
            this.camDesiredPos.y = minCamY;
          } else if (this.camDesiredPos.y * frac + this.camTargetPos.y * (1 - frac) < minCamY) {
            this.camDesiredPos.y = Math.max(this.camDesiredPos.y, minCamY + 0.35);
          }
        }
      }

      const damp = 1 - Math.exp(-(safeDist < this.actualCamDist + 0.25 ? 18 : 9.5) * dt);
      this.camera.position.lerp(this.camDesiredPos, damp);
      if (this.screenShake > 0.001) {
        this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
        this.camera.position.y += (Math.random() - 0.5) * this.screenShake;
      }
      this.camera.lookAt(this.camTargetPos);

      let best: NearbyPrompt | null = null;
      for (const it of world.interactables) {
        if (it.collected || !it.mesh.visible) continue;
        const d = Math.hypot(this.playerPos.x - it.x, this.playerPos.z - it.z);
        if (d <= it.radius && (!best || d < best.distance)) {
          best = { id: it.id, label: it.label, sublabel: it.sublabel, kind: it.kind, distance: d };
        }
      }
      const nextId = best?.id ?? null;
      if (nextId !== this.lastNearbyId) {
        this.lastNearbyId = nextId;
        this.currentNearby = best;
        this.callbacks.onNearbyChange(best);
      }

      // Update Level 1 footprints trail, torn note & objective arrow
      const activeQuest = LEVEL_QUESTS[0];
      if (this.questOverlay && activeQuest) {
        const terrainFn = world.physics.terrainHeight ?? (() => 0);
        if (!this.paused && !this.questCompleted && this.questStepIndex < activeQuest.steps.length) {
          const step = activeQuest.steps[this.questStepIndex];
          const dStep = Math.hypot(this.playerPos.x - step.x, this.playerPos.z - step.z);
          if (dStep <= step.triggerRadius) {
            const isFinal = this.questStepIndex === activeQuest.steps.length - 1;
            const reachedIdx = this.questStepIndex;
            this.questStepIndex += 1;
            if (isFinal) {
              this.questCompleted = true;
              this.celebrateTimer = 2.0;
              this.mochiHappyTimer = 2.4;
              audio.playStarFanfare();
              this.spawnBurst('#ffd166', 28, true, this.playerPos.y + 1.4);
            } else {
              audio.playCollect();
              this.spawnBurst('#ffd166', 12, true, this.playerPos.y + 0.8);
            }
            this.haptic(isFinal ? 28 : 14);
            this.callbacks.onQuestStepReached?.(step.id, reachedIdx, isFinal);
          }
        }

        const objState = this.questOverlay.update(
          dt,
          this.elapsedTime,
          this.camera,
          Math.max(1, this.container.clientWidth || window.innerWidth),
          Math.max(1, this.container.clientHeight || window.innerHeight),
          this.playerPos,
          terrainFn,
          this.questStepIndex,
          this.questCompleted
        );
        const nowMs = performance.now();
        if (nowMs - this.lastObjEmitMs >= 50 || !objState.active) {
          this.lastObjEmitMs = nowMs;
          this.callbacks.onObjectiveScreenChange?.(objState);
        }
      }
    }

    for (let i = this.particlePool.length - 1; i >= 0; i--) {
      const p = this.particlePool[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.mesh);
        this.particlePool.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 3;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('error', this.onWindowError);
    window.removeEventListener('unhandledrejection', this.onUnhandledRejection);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    if (this.currentWorld) this.currentWorld.dispose();
    if (this.finaleScene) {
      this.scene.remove(this.finaleScene.root);
      this.finaleScene.dispose();
      this.finaleScene = null;
    }
    if (this.questOverlay) {
      this.scene.remove(this.questOverlay.group);
      this.questOverlay.dispose();
      this.questOverlay = null;
    }
    this.rainLines.geometry.dispose();
    this.rainMat.dispose();
    this.extraPetals.geometry.dispose();
    this.extraPetalsMat.dispose();
    this.defaultEnv.dispose();
    this.shadowTex.dispose();
    this.particleGeo.dispose();
    this.dustGeo.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
