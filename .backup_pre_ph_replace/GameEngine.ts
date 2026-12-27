import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { WORLDS } from '../data/worlds';
import { CharacterStyle, NearbyPrompt, SaveData, WorldId } from '../types/game';
import { createJeetuCharacter, createMochiCompanion, MochiRig, PlayerRig } from './characters';
import { loadHdriEnvironment, WELCOME_GARDEN_HDRI } from './externalAssets';
import { createContactShadowTexture } from './textures';
import { buildWorldScene, BuiltWorld } from './worldBuilders';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface EngineCallbacks {
  onNearbyChange: (prompt: NearbyPrompt | null) => void;
  onInteract: (id: string, kind: string, meta?: Record<string, string | number>) => void;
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
  private maxAnisotropy: number;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private defaultEnv: THREE.Texture;
  private currentWorldId: WorldId = 'welcome_garden';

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

  private camYaw = 0;
  private camPitch = 0.42;
  private camDistance = 12.6;
  private camTargetPos = new THREE.Vector3();
  private camDesiredPos = new THREE.Vector3();
  private screenShake = 0;

  private titleMode = true;
  private paused = false;
  private runToggled = false;
  private cameraTurnDir = 0;
  private keys = new Set<string>();
  private joystick = { x: 0, y: 0 };
  private pointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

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

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.defaultEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.defaultEnv;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      360
    );

    // Three-point studio PBR outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight('#c7e3ff', '#8cb386', 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff1d1', 2.25);
    this.keyLight.position.set(20, 32, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -28;
    this.keyLight.shadow.camera.right = 28;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -28;
    this.keyLight.shadow.bias = -0.0003;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Cool rim backlight for dreamy silhouette separation
    this.rimLight = new THREE.DirectionalLight('#c9d8ff', 0.85);
    this.rimLight.position.set(-22, 16, -24);
    this.scene.add(this.rimLight);

    // Soft local accent pool light at plaza center
    this.accentPool = new THREE.PointLight('#ffdca3', 14, 24, 1.5);
    this.accentPool.position.set(0, 4.2, 0);
    this.scene.add(this.accentPool);

    this.shadowTex = createContactShadowTexture();
    this.player = createJeetuCharacter(initialSave.characterStyle, this.shadowTex);
    this.mochi = createMochiCompanion(this.shadowTex);
    this.scene.add(this.player.group);
    this.scene.add(this.mochi.group);
    this.scene.add(this.particleGroup);

    this.loadWorld(initialSave.currentWorldId, initialSave);

    if (!this.isSoftwareGl) {
      const cw = container.clientWidth || window.innerWidth;
      const ch = Math.max(1, container.clientHeight || window.innerHeight);
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.max(1, Math.floor(cw / 2)), Math.max(1, Math.floor(ch / 2))), 0.28, 0.55, 0.88);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastFrameMs = performance.now();
    this.loop();
  }

  public loadWorld(worldId: WorldId, save: SaveData = this.saveRef.current) {
    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.root);
      this.currentWorld.dispose();
      this.currentWorld = null;
    }

    this.currentWorldId = worldId;
    const cfg = WORLDS[worldId];
    this.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
    this.scene.background = new THREE.Color(cfg.skyBottom);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.keyLight.color.set(cfg.keyColor);
    this.keyLight.intensity = cfg.keyIntensity;
    this.keyLight.position.set(...cfg.keyPos);
    this.accentPool.color.set(cfg.accentHex);

    if (worldId === 'welcome_garden') {
      void loadHdriEnvironment(WELCOME_GARDEN_HDRI, this.renderer)
        .then((envTex) => {
          if (!this.disposed && this.currentWorldId === 'welcome_garden') {
            this.scene.environment = envTex;
            this.scene.environmentIntensity = 0.85;
          }
        })
        .catch((err) => console.warn('[JEETU Assets] HDRI fallback to RoomEnvironment:', err));
    } else {
      this.scene.environment = this.defaultEnv;
      this.scene.environmentIntensity = 1.0;
    }

    this.currentWorld = buildWorldScene(worldId, save, this.shadowTex, this.maxAnisotropy);
    this.scene.add(this.currentWorld.root);

    this.playerPos.set(cfg.spawnPos[0], 0, cfg.spawnPos[1]);
    this.playerVel.set(0, 0, 0);
    this.playerVy = 0;
    this.airborne = false;
    this.squashY = 1;
    this.playerYaw = Math.PI;
    this.prevYaw = Math.PI;
    this.mochiPos.set(cfg.spawnPos[0] + 1.5, 0, cfg.spawnPos[1] + 1.2);
    this.camYaw = 0;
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

  public triggerJump() {
    if (this.titleMode || this.paused || this.airborne) return;
    this.airborne = true;
    this.playerVy = 7.4;
    this.squashY = 1.22;
    this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 5);
  }

  public updateCharacterStyle(style: CharacterStyle) {
    this.player.updateStyle(style);
  }

  public applyQuality(quality: SaveData['settings']['quality']) {
    if (this.isSoftwareGl) return;
    const dpr = quality === 'low' ? 1 : quality === 'medium' ? Math.min(window.devicePixelRatio, 1.4) : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.keyLight.castShadow = quality !== 'low';
  }

  public triggerInteract() {
    if (this.titleMode || this.paused) return;
    if (this.currentNearby) {
      this.callbacks.onInteract(
        this.currentNearby.id,
        this.currentNearby.kind,
        this.currentWorld?.interactables.find((i) => i.id === this.currentNearby!.id)?.meta
      );
    } else {
      // Pressing Space away from interactables gives a joyful jump!
      this.triggerJump();
    }
  }

  private spawnDustPuff(x: number, z: number, count = 3) {
    const mat = new THREE.MeshBasicMaterial({ color: '#fff4ec', transparent: true, opacity: 0.65 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.dustGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.4, 0.14, z + (Math.random() - 0.5) * 0.4);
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
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.titleMode || this.paused) return;
    this.pointerDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointerDragging || this.titleMode || this.paused) return;
    const sens = this.saveRef.current.settings.cameraSensitivity;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.006 * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004 * sens, 0.18, 0.94);
  };

  private onPointerUp = () => {
    this.pointerDragging = false;
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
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
      if (this.disposed) {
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
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;
    this.elapsedTime += dt;

    this.step(dt);
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private step(dt: number) {
    const world = this.currentWorld;
    if (!world) return;

    world.tick(dt, this.elapsedTime, this.saveRef.current);

    if (this.celebrateTimer > 0) this.celebrateTimer -= dt;
    if (this.mochiHappyTimer > 0) this.mochiHappyTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    // Subtle accent light breathing
    this.accentPool.intensity = 13 + Math.sin(this.elapsedTime * 1.8) * 2.5;

    if (this.titleMode) {
      if (this.currentWorldId === 'welcome_garden') {
        const sway = Math.sin(this.elapsedTime * 0.22);
        this.camera.position.set(-4.2 + sway * 3.8, 11.4 + Math.cos(this.elapsedTime * 0.17) * 0.7, 22.8 - Math.abs(sway) * 1.4);
        this.camera.lookAt(0.8, 2.5, -2.4);
      } else {
        const orbitA = this.elapsedTime * 0.14 + 0.55;
        this.camera.position.set(Math.sin(orbitA) * 23, 12.2, Math.cos(orbitA) * 23);
        this.camera.lookAt(0, 2.2, -1.5);
      }
      this.player.animate(dt, 0, this.elapsedTime, false, false, 0, 0, 1);
      this.mochi.animate(dt, false, this.elapsedTime, false);
    } else {
      if (!this.paused) {
        if (this.keys.has('KeyQ') || this.cameraTurnDir > 0) this.camYaw += dt * 1.9;
        if (this.keys.has('KeyC') || this.cameraTurnDir < 0) this.camYaw -= dt * 1.9;
      }

      let inX = 0;
      let inZ = 0;
      if (!this.paused) {
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
        inX += this.joystick.x;
        inZ -= this.joystick.y;
      }

      const inputMag = Math.min(1, Math.hypot(inX, inZ));
      const running = this.runToggled || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const maxSpeed = running ? 10.2 : 6.4;

      this._forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      this._right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      this._move.set(0, 0, 0);
      if (inputMag > 0.05) {
        this._move.addScaledVector(this._forward, inZ).addScaledVector(this._right, inX).normalize().multiplyScalar(maxSpeed * inputMag);
      }

      const accel = 1 - Math.exp(-(this.airborne ? 5.5 : 11.5) * dt);
      this.playerVel.lerp(this._move, accel);
      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;

      // Vertical jump physics + landing squash
      if (this.airborne) {
        this.playerVy -= 20.5 * dt;
        this.playerPos.y += this.playerVy * dt;
        if (this.playerPos.y <= 0) {
          this.playerPos.y = 0;
          this.playerVy = 0;
          this.airborne = false;
          this.squashY = 0.78;
          this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 6);
        }
      }
      this.squashY = THREE.MathUtils.lerp(this.squashY, 1.0, 1 - Math.exp(-12 * dt));

      // Keep shadow pinned on the ground while scaling softly with jump height
      this.player.shadow.position.y = -this.playerPos.y + 0.025;
      this.player.shadow.scale.setScalar(Math.max(0.55, 1 - this.playerPos.y * 0.14));

      // Island boundary & obstacle collision
      const maxR = world.islandRadius - 1.5;
      const distSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
      if (distSq > maxR * maxR) {
        const d = Math.sqrt(distSq);
        this.playerPos.x = (this.playerPos.x / d) * maxR;
        this.playerPos.z = (this.playerPos.z / d) * maxR;
      }
      for (const col of world.colliders) {
        const dx = this.playerPos.x - col.x;
        const dz = this.playerPos.z - col.z;
        const minD = col.radius + 0.55;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          this.playerPos.x = col.x + (dx / d) * minD;
          this.playerPos.z = col.z + (dz / d) * minD;
        }
      }

      const speed = Math.hypot(this.playerVel.x, this.playerVel.z);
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

      // Soft running footstep puffs
      if (!this.airborne && speed > 5.2) {
        this.stepDustTimer -= dt;
        if (this.stepDustTimer <= 0) {
          this.stepDustTimer = 0.2;
          this.spawnDustPuff(this.playerPos.x, this.playerPos.z, 2);
        }
      }

      this.player.group.position.copy(this.playerPos);
      this.player.group.rotation.y = this.playerYaw;
      this.player.animate(dt, speed, this.elapsedTime, this.celebrateTimer > 0, this.airborne, this.playerVy, turnRate, this.squashY);

      // Mochi smooth non-blocking follow AI
      const mdx = this.playerPos.x - this.mochiPos.x;
      const mdz = this.playerPos.z - this.mochiPos.z;
      const mDist = Math.hypot(mdx, mdz);
      let hopping = false;
      if (mDist > 2.35) {
        hopping = true;
        const followRate = Math.min(8.2, (mDist - 1.6) * 2.2);
        this.mochiPos.x += (mdx / mDist) * followRate * dt;
        this.mochiPos.z += (mdz / mDist) * followRate * dt;
        this.mochi.group.rotation.y = Math.atan2(mdx, mdz);
      } else if (mDist < 1.25 && mDist > 0.01) {
        this.mochiPos.x -= (mdx / mDist) * 1.4 * dt;
        this.mochiPos.z -= (mdz / mDist) * 1.4 * dt;
      }
      this.mochi.group.position.copy(this.mochiPos);
      this.mochi.animate(dt, hopping, this.elapsedTime, this.mochiHappyTimer > 0);

      // Dynamic FOV subtle rush when running + exponential damped camera
      const targetFov = running && speed > 5 ? 52 : 48;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-6 * dt));
        this.camera.updateProjectionMatrix();
      }
      const horiz = Math.cos(this.camPitch) * this.camDistance;
      const vert = Math.sin(this.camPitch) * this.camDistance + 2.2;
      this.camDesiredPos.set(
        this.playerPos.x + Math.sin(this.camYaw) * horiz,
        vert,
        this.playerPos.z + Math.cos(this.camYaw) * horiz
      );
      const damp = 1 - Math.exp(-8.5 * dt);
      this.camera.position.lerp(this.camDesiredPos, damp);
      if (this.screenShake > 0.001) {
        this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
        this.camera.position.y += (Math.random() - 0.5) * this.screenShake;
      }
      this.camTargetPos.set(this.playerPos.x, 1.45 + this.playerPos.y * 0.45, this.playerPos.z);
      this.camera.lookAt(this.camTargetPos);

      // Check closest active interactable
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
    }

    // Update burst & dust particles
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
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    if (this.currentWorld) this.currentWorld.dispose();
    this.shadowTex.dispose();
    this.particleGeo.dispose();
    this.dustGeo.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
