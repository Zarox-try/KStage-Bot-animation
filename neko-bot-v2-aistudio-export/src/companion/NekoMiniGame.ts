import * as THREE from 'three';

/**
 * Neko-Bot v2 — On-Demand 3D Mini-Game: "Attrape-Étoiles / Poursuite Laser"
 *
 * ZERO-COST INVARIANT:
 * - Zero geometries, zero materials, zero timers, zero raycasts exist until `start()` is called.
 * - Strict Face-Exclusion Perimeter Ring so stars NEVER overlap Neko's eyes/face.
 * - `stop()` disposes all GPU objects cleanly and returns Neko smoothly to `sit`.
 */

const BEST_SCORE_KEY = 'neko-minigame-best';
const GAME_DURATION = 25.0;

export interface NekoMiniGameState {
  active: boolean;
  finished: boolean;
  score: number;
  combo: number;
  maxCombo: number;
  bestScore: number;
  timeLeft: number;
}

export interface MiniGameBackboneBridge {
  setMiniGameState: (mg: {
    active: boolean;
    targetX?: number;
    targetY?: number;
    targetZ?: number;
    swatSide?: number;
    swatProgress?: number;
  }) => void;
  triggerMiniGameSwat: (tx: number, ty: number, side: number) => void;
  setExpression: (expr: any, holdSeconds?: number) => void;
  spawnBurst: (kind?: 'note1' | 'note2' | 'heart' | 'sparkle' | 'star', count?: number) => void;
  triggerTrick: (trick: any) => void;
  setPose: (pose: any) => void;
}

interface StarOrb {
  mesh: THREE.Mesh;
  haloMat: THREE.SpriteMaterial;
  isGold: boolean;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  age: number;
  life: number;
  caught: boolean;
  catchAnim: number;
}

function readBestScore(): number {
  try {
    const v = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

function writeBestScore(score: number) {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage limits
  }
}

function makeStarCrystalGeo(outerR = 0.068, innerR = 0.032, depth = 0.034): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.42,
    bevelSize: depth * 0.28,
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

function makeHaloSpriteTex(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S / 2);
  g.addColorStop(0.0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1.0, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isInsideFaceExclusion(x: number, y: number): boolean {
  return Math.abs(x) < 0.48 && y < 0.96;
}

export class NekoMiniGame {
  public active = false;
  public finished = false;
  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public bestScore = readBestScore();
  public timeLeft = GAME_DURATION;
  public laserPos = new THREE.Vector3(0.62, 0.54, 0.36);
  public laserActive = false;
  public orbs: StarOrb[] = [];

  private scene: THREE.Scene;
  private neko: MiniGameBackboneBridge;
  private onStateChange: ((st: NekoMiniGameState) => void) | null;
  private comboTimer = 0;
  private swatTimer = 0;
  private swatSide = 1;
  private spawnTimer = 0;
  private elapsed = 0;
  private group: THREE.Group | null = null;
  private laserDot: THREE.Mesh | null = null;
  private laserRing: THREE.Mesh | null = null;
  private raycaster = new THREE.Raycaster();
  private playPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.36);
  private tmpVec = new THREE.Vector3();
  private ndc = new THREE.Vector2();
  private resources: Array<{ dispose: () => void }> = [];
  private lastHudEmit = 0;

  private starGeo: THREE.BufferGeometry | null = null;
  private goldStarGeo: THREE.BufferGeometry | null = null;
  private haloTex: THREE.CanvasTexture | null = null;
  private goldHaloTex: THREE.CanvasTexture | null = null;
  private laserTex: THREE.CanvasTexture | null = null;
  private matStarCyan: THREE.MeshStandardMaterial | null = null;
  private matStarPink: THREE.MeshStandardMaterial | null = null;
  private matStarGold: THREE.MeshStandardMaterial | null = null;

  constructor(
    scene: THREE.Scene,
    neko: MiniGameBackboneBridge,
    onStateChange: ((st: NekoMiniGameState) => void) | null = null
  ) {
    this.scene = scene;
    this.neko = neko;
    this.onStateChange = onStateChange;
  }

  start() {
    if (this.active) this.stop();
    this.active = true;
    this.finished = false;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.bestScore = readBestScore();
    this.timeLeft = GAME_DURATION;
    this.comboTimer = 0;
    this.swatTimer = 0;
    this.spawnTimer = 0.25;
    this.elapsed = 0;
    this.laserPos.set(0.62, 0.54, 0.36);
    this.laserActive = false;

    this.group = new THREE.Group();
    this.group.name = 'NekoMiniGameGroup';
    this.scene.add(this.group);

    this.starGeo = makeStarCrystalGeo(0.068, 0.032, 0.032);
    this.goldStarGeo = makeStarCrystalGeo(0.082, 0.038, 0.036);
    this.haloTex = makeHaloSpriteTex('rgba(255,255,255,0.88)', 'rgba(56,220,255,0.40)', 'rgba(56,220,255,0)');
    this.goldHaloTex = makeHaloSpriteTex('rgba(255,250,210,0.90)', 'rgba(251,191,36,0.44)', 'rgba(251,191,36,0)');
    this.laserTex = makeHaloSpriteTex('rgba(255,255,255,0.95)', 'rgba(244,63,94,0.55)', 'rgba(244,63,94,0)');

    this.matStarCyan = new THREE.MeshStandardMaterial({
      color: '#5eead4', emissive: '#06b6d4', emissiveIntensity: 1.5,
      roughness: 0.16, metalness: 0.18
    });
    this.matStarPink = new THREE.MeshStandardMaterial({
      color: '#f9a8d4', emissive: '#ec4899', emissiveIntensity: 1.5,
      roughness: 0.16, metalness: 0.18
    });
    this.matStarGold = new THREE.MeshStandardMaterial({
      color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.8,
      roughness: 0.12, metalness: 0.35
    });

    const dotGeo = new THREE.SphereGeometry(0.018, 12, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: '#ff3b78' });
    this.laserDot = new THREE.Mesh(dotGeo, dotMat);
    this.laserDot.position.copy(this.laserPos);
    const dotHaloMat = new THREE.SpriteMaterial({
      map: this.laserTex, color: '#ff3b78', transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const dotHalo = new THREE.Sprite(dotHaloMat);
    dotHalo.scale.set(0.13, 0.13, 1);
    this.laserDot.add(dotHalo);

    const ringGeo = new THREE.TorusGeometry(0.038, 0.0038, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#fda4af', transparent: true, opacity: 0.78 });
    this.laserRing = new THREE.Mesh(ringGeo, ringMat);
    this.laserDot.add(this.laserRing);
    this.group.add(this.laserDot);

    this.resources = [
      this.starGeo, this.goldStarGeo, dotGeo, ringGeo,
      this.haloTex, this.goldHaloTex, this.laserTex,
      this.matStarCyan, this.matStarPink, this.matStarGold, dotMat, dotHaloMat, ringMat
    ];

    this.orbs = [];
    this.spawnOrb(false, -0.66, 0.56);
    this.spawnOrb(false, 0.68, 0.46);
    this.spawnOrb(true, -0.58, 0.90);

    this.neko.setMiniGameState({ active: true, targetX: 0.62, targetY: 0.54, targetZ: 0.36, swatSide: 1, swatProgress: 0 });
    this.neko.setExpression('excited');
    this.neko.spawnBurst('star', 3);
    this.emitHud(true);
  }

  private spawnOrb(forceGold = false, fixedX: number | null = null, fixedY: number | null = null) {
    if (!this.group || this.orbs.length >= 4 || !this.starGeo || !this.goldStarGeo) return;
    const isGold = forceGold || Math.random() < 0.25;
    const mat = isGold
      ? this.matStarGold!
      : (Math.random() < 0.5 ? this.matStarCyan! : this.matStarPink!);
    const mesh = new THREE.Mesh(isGold ? this.goldStarGeo : this.starGeo, mat);
    const haloMat = new THREE.SpriteMaterial({
      map: isGold ? this.goldHaloTex : this.haloTex,
      color: isGold ? '#fde047' : '#38e8ff',
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(isGold ? 0.25 : 0.20, isGold ? 0.25 : 0.20, 1);
    mesh.add(halo);

    let x = fixedX;
    let y = fixedY;
    if (x === null || y === null) {
      for (let attempt = 0; attempt < 16; attempt++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const candX = side * (0.54 + Math.random() * 0.34);
        const candY = 0.32 + Math.random() * 0.62;
        if (isInsideFaceExclusion(candX, candY)) continue;
        const tooClose = this.orbs.some((o) => Math.hypot(o.baseX - candX, o.baseY - candY) < 0.28);
        if (!tooClose) {
          x = candX;
          y = candY;
          break;
        }
      }
      if (x === null || y === null) {
        const side = Math.random() < 0.5 ? -1 : 1;
        x = side * 0.68;
        y = 0.48 + Math.random() * 0.36;
      }
    }
    const z = 0.24 + (Math.random() - 0.5) * 0.12;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.01);
    this.group.add(mesh);
    this.orbs.push({
      mesh,
      haloMat,
      isGold,
      baseX: x,
      baseY: y,
      baseZ: z,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      life: isGold ? 5.2 : 7.0,
      caught: false,
      catchAnim: 0
    });
  }

  handlePointerMove(ndcX: number, ndcY: number, camera: THREE.Camera) {
    if (!this.active || this.finished) return;
    this.ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.ndc, camera);
    if (this.raycaster.ray.intersectPlane(this.playPlane, this.tmpVec)) {
      this.laserPos.x = THREE.MathUtils.clamp(this.tmpVec.x, -0.96, 0.96);
      this.laserPos.y = THREE.MathUtils.clamp(this.tmpVec.y, 0.18, 1.04);
      this.laserPos.z = 0.34;
      this.laserActive = true;
    }
  }

  handlePointerClick(ndcX: number, ndcY: number, camera: THREE.Camera): boolean {
    if (!this.active || this.finished) return false;
    this.handlePointerMove(ndcX, ndcY, camera);
    let bestOrb: StarOrb | null = null;
    let bestDist = 0.26;
    for (const orb of this.orbs) {
      if (orb.caught) continue;
      const d = Math.hypot(orb.mesh.position.x - this.laserPos.x, orb.mesh.position.y - this.laserPos.y);
      if (d < bestDist) {
        bestDist = d;
        bestOrb = orb;
      }
    }
    if (bestOrb) {
      this.catchOrb(bestOrb);
      return true;
    }
    this.swatTimer = 0.34;
    this.swatSide = this.laserPos.x < 0 ? -1 : 1;
    this.neko.triggerMiniGameSwat(this.laserPos.x, this.laserPos.y, this.swatSide);
    return true;
  }

  catchOrb(orb: StarOrb) {
    if (orb.caught) return;
    orb.caught = true;
    orb.catchAnim = 0;

    this.combo = this.comboTimer > 0 ? Math.min(8, this.combo + 1) : 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = 2.8;

    const basePts = orb.isGold ? 3 : 1;
    const mult = this.combo >= 5 ? 3 : this.combo >= 3 ? 2 : 1;
    this.score += basePts * mult;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      writeBestScore(this.bestScore);
    }

    this.swatTimer = 0.38;
    this.swatSide = orb.mesh.position.x < 0 ? -1 : 1;
    this.neko.triggerMiniGameSwat(orb.mesh.position.x, orb.mesh.position.y, this.swatSide);
    this.neko.spawnBurst(orb.isGold ? 'star' : 'sparkle', orb.isGold ? 4 : 2);
    if (this.combo >= 4) {
      this.neko.setExpression('starstruck');
      this.neko.spawnBurst('heart', 2);
    } else if (this.combo >= 2 || orb.isGold) {
      this.neko.setExpression('love');
    } else {
      this.neko.setExpression('excited');
    }
    this.emitHud(true);
  }

  update(dt: number) {
    if (!this.active) return;
    const cdt = Math.min(0.05, Math.max(0.001, dt));
    this.elapsed += cdt;

    if (!this.finished) {
      this.timeLeft = Math.max(0, this.timeLeft - cdt);
      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - cdt);
        if (this.comboTimer === 0) this.combo = 0;
      }
      if (this.swatTimer > 0) {
        this.swatTimer = Math.max(0, this.swatTimer - cdt);
      }

      if (this.laserDot) {
        this.laserDot.visible = true;
        this.laserDot.position.lerp(this.laserPos, 1 - Math.exp(-22 * cdt));
        if (this.laserRing) {
          const pulse = 1 + Math.sin(this.elapsed * 10) * 0.14;
          this.laserRing.scale.setScalar(pulse);
          this.laserRing.rotation.z = this.elapsed * 3.5;
        }
      }

      if (this.laserActive) {
        for (const orb of this.orbs) {
          if (!orb.caught && orb.age > 0.25) {
            const d = Math.hypot(orb.mesh.position.x - this.laserPos.x, orb.mesh.position.y - this.laserPos.y);
            if (d < 0.16) {
              this.catchOrb(orb);
              break;
            }
          }
        }
      }

      this.spawnTimer -= cdt;
      if (this.spawnTimer <= 0 && this.orbs.filter((o) => !o.caught).length < 3) {
        this.spawnOrb(false);
        this.spawnTimer = 0.75 + Math.random() * 0.45;
      }

      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const o = this.orbs[i];
        o.age += cdt;
        if (o.caught) {
          o.catchAnim += cdt * 5.2;
          const sc = Math.max(0.001, (1 + o.catchAnim * 0.85) * (1 - o.catchAnim));
          o.mesh.scale.setScalar(sc);
          o.mesh.rotation.z += cdt * 14;
          o.haloMat.opacity = Math.max(0, 0.55 * (1 - o.catchAnim));
          if (o.catchAnim >= 1) {
            this.group?.remove(o.mesh);
            o.haloMat.dispose();
            this.orbs.splice(i, 1);
          }
        } else {
          const popIn = Math.min(1, o.age * 4.5);
          const fadeOut = o.age > o.life - 0.5 ? Math.max(0, (o.life - o.age) / 0.5) : 1;
          const wobble = 1 + Math.sin(this.elapsed * 5.5 + o.phase) * 0.07;
          o.mesh.scale.setScalar(Math.max(0.01, popIn * fadeOut * wobble));
          o.mesh.position.set(
            o.baseX + Math.sin(this.elapsed * 1.8 + o.phase) * 0.035,
            o.baseY + Math.sin(this.elapsed * 3.1 + o.phase) * 0.035,
            o.baseZ
          );
          o.mesh.rotation.y = Math.sin(this.elapsed * (o.isGold ? 2.6 : 1.9) + o.phase) * 0.52;
          o.mesh.rotation.z = Math.sin(this.elapsed * 2.2 + o.phase) * 0.18;
          if (o.age >= o.life) {
            this.group?.remove(o.mesh);
            o.haloMat.dispose();
            this.orbs.splice(i, 1);
          }
        }
      }

      let tx = this.laserPos.x;
      let ty = this.laserPos.y;
      let tz = this.laserPos.z;
      if (!this.laserActive && this.orbs.length > 0) {
        const targetOrb = this.orbs.find((o) => !o.caught);
        if (targetOrb) {
          tx = targetOrb.mesh.position.x;
          ty = targetOrb.mesh.position.y;
          tz = targetOrb.mesh.position.z;
        }
      }
      this.neko.setMiniGameState({
        active: true,
        targetX: tx,
        targetY: ty,
        targetZ: tz,
        swatSide: this.swatSide || (tx < 0 ? -1 : 1),
        swatProgress: this.swatTimer > 0 ? 1 - this.swatTimer / 0.38 : 0
      });

      if (this.timeLeft <= 0) {
        this.finishGame();
      } else if (this.elapsed - this.lastHudEmit >= 0.1) {
        this.emitHud(false);
      }
    }
  }

  private finishGame() {
    this.finished = true;
    if (this.laserDot) this.laserDot.visible = false;
    for (const o of this.orbs) {
      this.group?.remove(o.mesh);
      o.haloMat.dispose();
    }
    this.orbs = [];
    this.neko.setMiniGameState({ active: false });
    this.neko.triggerTrick('victory_pose');
    this.neko.spawnBurst('star', 4);
    this.neko.spawnBurst('heart', 2);
    this.emitHud(true);
  }

  private emitHud(force: boolean) {
    if (!force && this.elapsed - this.lastHudEmit < 0.09) return;
    this.lastHudEmit = this.elapsed;
    if (this.onStateChange) this.onStateChange(this.getState());
  }

  getState(): NekoMiniGameState {
    return {
      active: this.active,
      finished: this.finished,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      bestScore: this.bestScore,
      timeLeft: Number(this.timeLeft.toFixed(1))
    };
  }

  stop() {
    if (!this.active && !this.group) return;
    this.active = false;
    this.finished = false;
    if (this.group) {
      for (const o of this.orbs) {
        this.group.remove(o.mesh);
        o.haloMat.dispose();
      }
      this.orbs = [];
      this.scene.remove(this.group);
      this.group = null;
    }
    for (const r of this.resources) {
      r?.dispose?.();
    }
    this.resources = [];
    this.laserDot = null;
    this.laserRing = null;
    this.neko.setMiniGameState({ active: false });
    this.neko.setPose('stand');
    this.neko.setExpression('happy');
    this.emitHud(true);
  }
}
