/**
 * Neko-Bot v2 Studio Scene Engine (K-STAGE Studio integration).
 *
 * Wraps the validated V14+ articulated procedural robotic kitten (`NekoV2Backbone`) +
 * on-demand zero-cost-when-inactive 3D mini-game (`NekoMiniGame`) with:
 * - Exact V14 Cinema Studio Softbox PMREM lighting (generated once, 0 post-processing passes, 0 shadow maps)
 * - Smooth Local (Obsidian/Cyan) <-> API (Gemini Porcelain/Gunmetal/Gold/Star/Halo) live morphing
 * - Adaptive FPS loop: 50 FPS active, 22 FPS calm idle, 0 FPS (`cancelAnimationFrame`) when paused / collapsed / Playtest F5
 * - 100% compatibility with `NekoCompanion.tsx`, `OnboardingTour.tsx`, `window.__NEKO_PERF__`, `window.__NEKO_DEMO__`
 * - Graceful `webglcontextlost` fallback
 */
import * as THREE from 'three';
import { NEKO_EXPRESSION_LIST, type NekoExpression, type NekoSkin } from './NekoFaceCanvas';
import {
  NEKO_TRICK_LIST,
  NekoV2Backbone,
  type LiveAudioFrame,
  type NekoBotVisualState,
  type NekoIdleBehavior,
  type NekoPose,
  type NekoTrick,
  type ParticleKind
} from './NekoV2Backbone';
import { NekoMiniGame, type NekoMiniGameState } from './NekoMiniGame';

export type { NekoSkin, NekoTrick, LiveAudioFrame, NekoBotVisualState, NekoIdleBehavior, NekoPose, NekoMiniGameState };

export interface NekoPerfTelemetry {
  avgRenderMs: number;
  p95RenderMs: number;
  triangles: number;
  mode: 'active' | 'idle' | 'paused';
  expression: NekoExpression;
  activeTrick: NekoTrick | null;
  paused: boolean;
  webglOk: boolean;
}

export interface NekoDemoHandle {
  triggerTrick: (trick: NekoTrick) => void;
  setExpression: (expr: NekoExpression, holdSeconds?: number) => void;
  setSkin: (skin: NekoSkin, animate?: boolean) => void;
  setCameraAngle: (yawRad: number) => void;
  setSimulatedAudio: (frame: LiveAudioFrame | null) => void;
  spawnBurst: (kind: ParticleKind, count?: number) => void;
  setPose: (pose: NekoPose) => void;
  setIdleBehavior: (behavior: NekoIdleBehavior, targetX?: number, targetZ?: number) => void;
  setBotState: (state: NekoBotVisualState, energy?: number, duration?: number) => void;
  startMiniGame: () => void;
  stopMiniGame: () => void;
  getMiniGameState: () => NekoMiniGameState | null;
  getTrickList: () => NekoTrick[];
  getExpressionList: () => NekoExpression[];
  getPose: () => {
    x: number; y: number; z: number;
    rotX: number; rotY: number; rotZ: number;
    headRotX: number; headRotY: number; headRotZ: number;
    scaleY: number;
    activeTrick: NekoTrick | null;
    expression: NekoExpression;
  };
  getState: () => {
    skin: NekoSkin;
    expression: NekoExpression;
    activeTrick: NekoTrick | null;
    triangles: number;
    dancing: boolean;
    miniGameActive: boolean;
    botVisualState: NekoBotVisualState;
  };
}

declare global {
  interface Window {
    __NEKO_PERF__?: NekoPerfTelemetry;
    __NEKO_DEMO__?: NekoDemoHandle;
  }
}

function createStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0e141f');
  const addPanel = (w: number, h: number, color: THREE.Color, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  addPanel(18.0, 9.5, new THREE.Color(1.02, 1.06, 1.14), [-0.6, 5.4, 3.0]);
  addPanel(11.5, 4.8, new THREE.Color(1.16, 1.10, 0.96), [1.8, 3.8, 4.4]);
  addPanel(2.4, 6.2, new THREE.Color(1.42, 1.24, 0.88), [-4.2, 2.2, 3.2]);
  addPanel(6.0, 6.2, new THREE.Color(0.34, 0.98, 1.22), [4.8, 2.6, -2.6]);
  addPanel(8.0, 5.2, new THREE.Color(0.92, 0.84, 0.72), [-5.2, 1.8, 2.2]);
  addPanel(9.0, 9.0, new THREE.Color(0.24, 0.26, 0.32), [0, -3.5, 0]);
  const rt = pmrem.fromScene(envScene, 0.095);
  pmrem.dispose();
  envScene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return rt.texture;
}

export class NekoBotScene {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTex: THREE.Texture;
  private backbone: NekoV2Backbone;
  private miniGame: NekoMiniGame | null = null;
  private onMiniGameChange: ((st: NekoMiniGameState) => void) | null = null;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private fillSoft: THREE.DirectionalLight;
  private rimCyan: THREE.DirectionalLight;
  private rimBackLeft: THREE.DirectionalLight;
  private lightColA = new THREE.Color();
  private lightColB = new THREE.Color();

  private onContextLost?: () => void;
  private liveAudioGetter?: () => LiveAudioFrame;
  private isPrimary: boolean;
  private simulatedAudio: LiveAudioFrame | null = null;
  private isPlayingAudio = false;
  private bpm = 120;
  private audioEnergy = 0;

  private hovered = false;
  private paused = false;
  private autoNapped = false;
  private disposed = false;
  private webglOk = true;
  private rafId: number | null = null;
  private lastFrameTs = 0;
  private lastActivityTs = performance.now();
  private cameraYaw = 0;
  private cameraDist = 3.68;
  private isWidePlayground = false;
  private renderTimes: number[] = [];
  private renderedFrames = 0;
  private triangles = 0;

  constructor(
    canvas: HTMLCanvasElement,
    width = 176,
    onContextLost?: () => void,
    liveAudioGetter?: () => LiveAudioFrame,
    isPrimary = true,
    height = width
  ) {
    this.canvas = canvas;
    this.onContextLost = onContextLost;
    this.liveAudioGetter = liveAudioGetter;
    this.isPrimary = isPrimary;
    this.isWidePlayground = width / Math.max(1, height) > 1.25;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false
    });
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.envTex = createStudioEnv(this.renderer);
    this.scene.environment = this.envTex;

    const aspect = width / Math.max(1, height);
    this.cameraDist = this.isWidePlayground ? 3.86 : 3.48;
    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.08, 30);
    this.camera.position.set(0.0, 0.90, this.cameraDist);
    this.camera.lookAt(0.0, 0.56, 0.0);

    this.hemiLight = new THREE.HemisphereLight('#c4dcf4', '#182232', 0.56);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight('#f4f7ff', 0.14);
    this.keyLight.position.set(-3.2, 5.2, 2.0);
    this.scene.add(this.keyLight);
    this.fillSoft = new THREE.DirectionalLight('#c4daf0', 0.30);
    this.fillSoft.position.set(-2.6, 0.45, 2.8);
    this.scene.add(this.fillSoft);
    this.rimCyan = new THREE.DirectionalLight('#4cdbff', 0.72);
    this.rimCyan.position.set(2.8, 2.8, -3.2);
    this.scene.add(this.rimCyan);
    this.rimBackLeft = new THREE.DirectionalLight('#54d2ff', 0.68);
    this.rimBackLeft.position.set(-2.8, 3.0, -3.2);
    this.scene.add(this.rimBackLeft);

    this.backbone = new NekoV2Backbone({ quality: 'studio', bubbles: false, idleAutonomy: true });
    this.scene.add(this.backbone.root);

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);

    if (this.isPrimary) {
      window.__NEKO_DEMO__ = {
        triggerTrick: (trick) => this.triggerTrick(trick),
        setExpression: (expr, holdSeconds = 4) => this.triggerExpression(expr, holdSeconds),
        setSkin: (skin, animate = true) => this.setSkin(skin, animate),
        setCameraAngle: (yawRad) => {
          this.cameraYaw = yawRad;
          this.updateCameraTransform();
        },
        setSimulatedAudio: (frame) => {
          this.simulatedAudio = frame;
          this.lastActivityTs = performance.now();
        },
        spawnBurst: (kind, count = 2) => {
          this.backbone.spawnBurst(kind, count);
          this.lastActivityTs = performance.now();
        },
        setPose: (pose) => this.setPose(pose),
        setIdleBehavior: (b, tx, tz) => {
          this.backbone.setIdleBehavior(b, tx, tz);
          this.lastActivityTs = performance.now();
        },
        setBotState: (st, energy = 0, dur = 0) => this.setBotVisualState(st, energy, dur),
        startMiniGame: () => this.startMiniGame(this.onMiniGameChange ?? undefined),
        stopMiniGame: () => this.stopMiniGame(),
        getMiniGameState: () => (this.miniGame ? this.miniGame.getState() : null),
        getTrickList: () => [...NEKO_TRICK_LIST],
        getExpressionList: () => [...NEKO_EXPRESSION_LIST],
        getPose: () => this.backbone.getPoseSummary(),
        getState: () => ({
          skin: this.backbone.skin,
          expression: (this.backbone.shownExpression === 'normal' ? 'idle' : this.backbone.shownExpression) as NekoExpression,
          activeTrick: this.backbone.activeTrick,
          triangles: this.triangles,
          dancing: this.backbone.liveAudio.playing,
          miniGameActive: Boolean(this.miniGame?.active),
          botVisualState: this.backbone.botVisualState
        })
      };
    }

    this.updateSkinLights();
    this.startLoop();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.webglOk = false;
    this.stopLoop();
    this.publishTelemetry('paused');
    this.onContextLost?.();
  };

  private canvasHeight = 210;

  private updateCameraTransform() {
    const baseDist = this.isWidePlayground ? 3.86 * (this.canvasHeight / 210) : 3.48;
    this.cameraDist += (baseDist - this.cameraDist) * 0.25;
    const x = Math.sin(this.cameraYaw) * this.cameraDist;
    const z = Math.cos(this.cameraYaw) * this.cameraDist;
    this.camera.position.set(x, 0.90, z);
    this.camera.lookAt(0.0, 0.56, 0.0);
  }

  private updateSkinLights() {
    const b = this.backbone.skinBlend;
    this.keyLight.intensity = 0.14 + b * 0.16;
    this.keyLight.color.copy(this.lightColA.set('#f4f7ff').lerp(this.lightColB.set('#fff7eb'), b));
    this.fillSoft.intensity = 0.30;
    this.fillSoft.color.copy(this.lightColA.set('#c4daf0').lerp(this.lightColB.set('#ffefe0'), b));
    this.hemiLight.intensity = 0.56 + b * 0.24;
    this.hemiLight.color.copy(this.lightColA.set('#c4dcf4').lerp(this.lightColB.set('#fff9f0'), b));
    this.hemiLight.groundColor.copy(this.lightColA.set('#182232').lerp(this.lightColB.set('#6c5a4f'), b));
    this.rimCyan.color.copy(this.lightColA.set('#4cdbff').lerp(this.lightColB.set('#c8b8ff'), b));
    this.rimCyan.intensity = 0.52 - b * 0.24;
    this.rimBackLeft.color.copy(this.lightColA.set('#54d2ff').lerp(this.lightColB.set('#ffe5be'), b));
    this.rimBackLeft.intensity = 0.38 - b * 0.20;
  }

  resize(width: number, height: number) {
    if (this.disposed || width <= 0 || height <= 0) return;
    this.canvasHeight = height;
    this.isWidePlayground = width / Math.max(1, height) > 1.25;
    this.cameraDist = this.isWidePlayground ? 3.86 * (height / 210) : 3.48;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.updateCameraTransform();
    this.renderer.setSize(width, height, false);
    this.lastActivityTs = performance.now();
  }

  setSkin(skin: NekoSkin, animate = true) {
    this.backbone.setSkin(skin, !animate);
    this.updateSkinLights();
    this.lastActivityTs = performance.now();
  }

  setPose(pose: NekoPose) {
    this.autoNapped = false;
    this.backbone.setPose(pose);
    this.lastActivityTs = performance.now();
  }

  setPointerNormalized(nx: number, ny: number) {
    this.lastActivityTs = performance.now();
    if (this.backbone.shownExpression === 'sleepy') this.backbone.setExpression('normal', 0);
    this.backbone.setLook(nx, -ny);
  }

  setHovered(h: boolean) {
    this.hovered = h;
    if (h) {
      this.lastActivityTs = performance.now();
      if (this.backbone.shownExpression === 'sleepy') this.backbone.setExpression('normal', 0);
    }
  }

  registerRub(distPx: number) {
    this.lastActivityTs = performance.now();
    this.backbone.registerHeadPet(distPx);
  }

  handleCanvasPointerMove(ndcX: number, ndcY: number, distPx: number): string | null {
    this.lastActivityTs = performance.now();
    if (this.miniGame?.active) {
      this.miniGame.handlePointerMove(ndcX, ndcY, this.camera);
      return 'minigame';
    }
    return this.backbone.handlePointerHover(ndcX, ndcY, this.camera, distPx);
  }

  handleCanvasClick(ndcX: number, ndcY: number): string | null {
    this.lastActivityTs = performance.now();
    if (this.miniGame?.active) {
      this.miniGame.handlePointerClick(ndcX, ndcY, this.camera);
      return 'minigame';
    }
    return this.backbone.handlePointerClick(ndcX, ndcY, this.camera);
  }

  triggerPet() {
    this.lastActivityTs = performance.now();
    this.backbone.triggerPet();
  }

  triggerTrick(trick: NekoTrick) {
    this.lastActivityTs = performance.now();
    this.backbone.triggerTrick(trick);
  }

  triggerRandomPlayfulTrick(): NekoTrick {
    this.lastActivityTs = performance.now();
    return this.backbone.triggerRandomPlayfulTrick();
  }

  triggerPeekaboo() {
    this.lastActivityTs = performance.now();
    this.backbone.triggerPeekaboo();
  }

  triggerExpression(expr: NekoExpression, holdSeconds = 2.6) {
    this.lastActivityTs = performance.now();
    this.backbone.activeTrick = null;
    this.backbone.setExpression(expr, holdSeconds);
    if (expr === 'thinking') {
      this.backbone.setBotVisualState('thinking', 0, holdSeconds);
    } else if (expr === 'concerned') {
      this.backbone.setBotVisualState('warning', 0, holdSeconds);
    } else if (expr === 'excited' || expr === 'starstruck') {
      this.backbone.spawnBurst('star', 2);
    } else if (expr === 'love') {
      this.backbone.spawnBurst('heart', 2);
    }
  }

  setBaseExpression(expr: NekoExpression) {
    this.backbone.setBaseExpression(expr);
  }

  setAudioState(playing: boolean, bpm: number, energy = 0.5) {
    this.isPlayingAudio = playing;
    this.bpm = Math.max(40, Math.min(260, bpm || 120));
    this.audioEnergy = Math.max(0, Math.min(1, energy));
    if (playing) {
      this.lastActivityTs = performance.now();
      if (this.backbone.activeTrick) {
        this.backbone.activeTrick = null;
        this.backbone.trickTime = 0;
      }
    }
  }

  setBotVisualState(state: NekoBotVisualState, speakingEnergy = 0, duration = 0) {
    this.lastActivityTs = performance.now();
    this.backbone.setBotVisualState(state, speakingEnergy, duration);
  }

  startMiniGame(onStateChange?: (st: NekoMiniGameState) => void) {
    this.lastActivityTs = performance.now();
    this.onMiniGameChange = onStateChange ?? this.onMiniGameChange;
    this.cameraYaw = 0;
    if (!this.miniGame) {
      this.miniGame = new NekoMiniGame(this.scene, this.backbone, this.onMiniGameChange);
    }
    this.miniGame.start();
  }

  stopMiniGame() {
    if (this.miniGame) {
      this.miniGame.stop();
      this.miniGame = null;
      this.backbone.setIdleBehavior('explore');
    }
    this.lastActivityTs = performance.now();
  }

  isMiniGameActive(): boolean {
    return Boolean(this.miniGame?.active);
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.stopLoop();
      this.publishTelemetry('paused');
    } else if (!this.disposed && this.webglOk) {
      this.lastFrameTs = performance.now();
      this.startLoop();
    }
  }

  private startLoop() {
    if (this.rafId !== null || this.paused || this.disposed || !this.webglOk) return;
    this.lastFrameTs = performance.now();

    const tick = (now: number) => {
      if (this.disposed || this.paused || !this.webglOk) return;
      this.rafId = requestAnimationFrame(tick);

      const liveAudio: LiveAudioFrame = this.simulatedAudio
        ? this.simulatedAudio
        : this.liveAudioGetter
          ? this.liveAudioGetter()
          : {
              playing: this.isPlayingAudio,
              bpm: this.bpm,
              beatPhase: ((this.backbone.time * (this.bpm / 60)) % 1 + 1) % 1,
              overall: this.isPlayingAudio ? this.audioEnergy : 0,
              bass: this.isPlayingAudio ? this.audioEnergy : 0,
              high: this.isPlayingAudio ? this.audioEnergy * 0.6 : 0
            };

      // When Live Vocal speaking drives setAudioState while editor music isn't playing, don't hijack speaking into music dance!
      const isMusicDancing = liveAudio.playing && this.backbone.botVisualState !== 'speaking';
      if (isMusicDancing) {
        this.backbone.setLiveAudioFrame(liveAudio);
        this.lastActivityTs = now;
      } else {
        this.backbone.setLiveAudioFrame(null);
      }

      const idleMs = now - this.lastActivityTs;
      const isActive =
        this.hovered ||
        isMusicDancing ||
        Boolean(this.backbone.activeTrick) ||
        Boolean(this.miniGame?.active) ||
        this.backbone.botVisualState !== 'idle' ||
        this.backbone.purrTimer > 0 ||
        this.backbone.boopTimer > 0 ||
        this.backbone.earTickleTimer > 0 ||
        this.backbone.hasActiveParticles() ||
        idleMs < 3200;

      const minInterval = !isActive ? 1000 / 22 : isMusicDancing && !this.hovered ? 1000 / 34 : 1000 / 50;
      const elapsed = now - this.lastFrameTs;
      if (elapsed < minInterval - 1.2) return;

      const dt = Math.min(0.05, Math.max(0.008, elapsed / 1000));
      this.lastFrameTs = now;

      if (!isMusicDancing && !this.backbone.activeTrick && !this.miniGame?.active && this.backbone.botVisualState === 'idle' && idleMs > 90_000 && this.backbone.pose !== 'nap') {
        this.autoNapped = true;
        this.backbone.setPose('nap');
        this.backbone.setExpression('sleepy', 0);
      } else if (this.autoNapped && idleMs < 500 && this.backbone.pose === 'nap') {
        this.autoNapped = false;
        this.backbone.setPose('stand');
        this.backbone.setExpression('normal', 0);
      }

      this.backbone.update(dt);
      if (this.miniGame?.active) this.miniGame.update(dt);
      this.updateSkinLights();
      this.updateCameraTransform();

      const t0 = performance.now();
      this.renderer.render(this.scene, this.camera);
      const rMs = performance.now() - t0;

      this.triangles = this.renderer.info.render.triangles;
      this.renderedFrames += 1;
      if (this.renderedFrames > 3) {
        this.renderTimes.push(rMs);
        if (this.renderTimes.length > 90) this.renderTimes.shift();
      }
      if (this.renderedFrames % 12 === 0 || this.renderedFrames === 4) {
        this.publishTelemetry(isActive ? 'active' : 'idle');
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private publishTelemetry(mode: NekoPerfTelemetry['mode']) {
    if (!this.isPrimary) return;
    const sorted = [...this.renderTimes].sort((a, b) => a - b);
    const avg = sorted.length > 0 ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;
    const p95 = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.95)] || avg : 0;
    window.__NEKO_PERF__ = {
      avgRenderMs: Number(avg.toFixed(3)),
      p95RenderMs: Number(p95.toFixed(3)),
      triangles: this.triangles,
      mode,
      expression: (this.backbone.shownExpression === 'normal' ? 'idle' : this.backbone.shownExpression) as NekoExpression,
      activeTrick: this.backbone.activeTrick,
      paused: this.paused,
      webglOk: this.webglOk
    };
  }

  dispose() {
    this.disposed = true;
    this.stopLoop();
    this.stopMiniGame();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.backbone.dispose();
    this.envTex.dispose();
    if (this.isPrimary && window.__NEKO_DEMO__) delete window.__NEKO_DEMO__;
    this.renderer.dispose();
  }
}
