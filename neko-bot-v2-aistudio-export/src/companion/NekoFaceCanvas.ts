import * as THREE from 'three';

/**
 * Neko-Bot v2 (V14+ Cinema & Full Companion Expressions) — Dual-eye optical iris & eyelid renderer.
 * Preserves 100% compatibility with existing `NekoSkin`, `NekoExpression`, and `NEKO_EXPRESSION_LIST` exports.
 */

export type NekoSkin = 'local' | 'api';

export type NekoExpression =
  | 'happy'
  | 'idle'
  | 'curious'
  | 'thinking'
  | 'surprised'
  | 'excited'
  | 'sleepy'
  | 'concerned'
  | 'vibing'
  | 'rave'
  | 'love'
  | 'peek'
  | 'yawn'
  | 'shy'
  | 'giggle'
  | 'proud'
  | 'dizzy'
  | 'starstruck'
  | 'cozy'
  | 'focused'
  | 'mischievous'
  | 'music_bliss';

export const NEKO_EXPRESSION_LIST: NekoExpression[] = [
  'happy',
  'idle',
  'curious',
  'thinking',
  'surprised',
  'excited',
  'sleepy',
  'concerned',
  'vibing',
  'rave',
  'love',
  'peek',
  'yawn',
  'shy',
  'giggle',
  'proud',
  'dizzy',
  'starstruck',
  'cozy',
  'focused',
  'mischievous',
  'music_bliss'
];

type Palette = {
  bg0: string;
  bg1: string;
  inner: string;
  mid: string;
  outer: string;
  edge: string;
  glow: string;
  lid: string;
  lidTop: string;
  lidRim: string;
  fiber: string;
  happyBg0: string;
  happyBg1: string;
};

const PALETTES: Record<NekoSkin, Palette> = {
  local: {
    bg0: '#02050a', bg1: '#010205',
    inner: '#9ef6ff', mid: '#12d2ff', outer: '#035e94', edge: '#011324',
    glow: '#1cdbff', lid: '#0d121a', lidTop: '#161e2b', lidRim: '#1e2a3b', fiber: '#99f6ff',
    happyBg0: '#0a0e15', happyBg1: '#06090e'
  },
  api: {
    bg0: '#14102a', bg1: '#0a081b',
    inner: '#ffeaab', mid: '#c6a2ff', outer: '#46cff8', edge: '#2a2058',
    glow: '#fde68a', lid: '#e6dac7', lidTop: '#efe5d4', lidRim: '#d9b25f', fiber: '#fef3c7',
    happyBg0: '#eae0cf', happyBg1: '#d8ccb8'
  }
};

const KEYS = Object.keys(PALETTES.local) as Array<keyof Palette>;

const ASYMMETRIC_EXPRESSIONS = new Set<string>([
  'peek', 'curious', 'concerned', 'yawn', 'giggle', 'dizzy', 'mischievous', 'shy'
]);

const ANIMATED_EXPRESSIONS = new Set<string>([
  'rave', 'love', 'dizzy', 'starstruck', 'vibing', 'music_bliss', 'thinking', 'focused', 'excited'
]);

export interface EyeUpdateParams {
  expression?: NekoExpression | 'normal';
  skin?: NekoSkin;
  skinBlend?: number;
  blink?: number;
  lookX?: number;
  lookY?: number;
  pulse?: number;
}

export class NekoFaceCanvas {
  public readonly size: number;
  public readonly canvasL: HTMLCanvasElement;
  public readonly canvasR: HTMLCanvasElement;
  public readonly canvas: HTMLCanvasElement;
  public readonly textureL: THREE.CanvasTexture;
  public readonly textureR: THREE.CanvasTexture;
  public readonly texture: THREE.CanvasTexture;

  private ctxL: CanvasRenderingContext2D;
  private ctxR: CanvasRenderingContext2D;
  private expression: string = 'normal';
  private skin: NekoSkin = 'local';
  private skinBlend = 0;
  private blink = 0;
  private lookX = 0;
  private lookY = 0;
  private pulse = 0;
  private time = 0;

  private sacc = { x: 0, y: 0, tx: 0, ty: 0, timer: 1.4 };
  private sig = '';
  private ca = new THREE.Color();
  private cb = new THREE.Color();
  private pal: Palette = { ...PALETTES.local };

  constructor(size = 256) {
    this.size = size;
    this.canvasL = document.createElement('canvas');
    this.canvasL.width = size;
    this.canvasL.height = size;
    const cL = this.canvasL.getContext('2d');
    if (!cL) throw new Error('2D context unavailable');
    this.ctxL = cL;
    this.textureL = new THREE.CanvasTexture(this.canvasL);
    this.textureL.colorSpace = THREE.SRGBColorSpace;
    this.textureL.anisotropy = 4;

    this.canvasR = document.createElement('canvas');
    this.canvasR.width = size;
    this.canvasR.height = size;
    const cR = this.canvasR.getContext('2d');
    if (!cR) throw new Error('2D context unavailable');
    this.ctxR = cR;
    this.textureR = new THREE.CanvasTexture(this.canvasR);
    this.textureR.colorSpace = THREE.SRGBColorSpace;
    this.textureR.anisotropy = 4;

    this.canvas = this.canvasL;
    this.texture = this.textureL;
    this.redraw();
  }

  setSkin(skin: NekoSkin) {
    this.skin = skin;
    this.skinBlend = skin === 'api' ? 1 : 0;
    this.sig = '';
    this.redraw();
  }

  getSkin(): NekoSkin {
    return this.skin;
  }

  setExpression(expr: NekoExpression | 'normal') {
    this.expression = expr === 'idle' ? 'normal' : expr;
    this.sig = '';
  }

  getExpression(): NekoExpression {
    return (this.expression === 'normal' ? 'idle' : this.expression) as NekoExpression;
  }

  update(dt: number, params: EyeUpdateParams = {}): boolean {
    this.time += dt;
    const rawExpr = params.expression || this.expression || 'normal';
    this.expression = rawExpr === 'idle' ? 'normal' : rawExpr;
    this.skin = params.skin || this.skin;
    this.skinBlend = params.skinBlend ?? (this.skin === 'api' ? 1 : 0);
    this.blink = THREE.MathUtils.clamp(params.blink ?? 0, 0, 1);
    this.lookX = params.lookX ?? 0;
    this.lookY = params.lookY ?? 0;
    this.pulse = THREE.MathUtils.clamp(params.pulse ?? 0, 0, 1.5);

    const s = this.sacc;
    s.timer -= dt;
    if (s.timer <= 0) {
      s.timer = 1.2 + Math.random() * 2.4;
      s.tx = (Math.random() - 0.5) * 0.16;
      s.ty = (Math.random() - 0.5) * 0.12;
    }
    const kk = 1 - Math.exp(-14 * dt);
    s.x += (s.tx - s.x) * kk;
    s.y += (s.ty - s.y) * kk;

    const animated = ANIMATED_EXPRESSIONS.has(this.expression) || this.skinBlend > 0.02;
    const animStep = animated ? Math.floor(this.time * 18) : 0;
    const nextSig = [
      this.expression,
      Math.round(this.skinBlend * 50),
      Math.round(this.blink * 50),
      Math.round((this.lookX + s.x * 0.2) * 50),
      Math.round((this.lookY + s.y * 0.2) * 50),
      Math.round(this.pulse * 16),
      animStep
    ].join('|');

    if (nextSig !== this.sig) {
      this.sig = nextSig;
      this.redraw();
      return true;
    }
    return false;
  }

  private palette(): Palette {
    const b = THREE.MathUtils.clamp(this.skinBlend, 0, 1);
    for (const k of KEYS) {
      this.ca.set(PALETTES.local[k]);
      this.cb.set(PALETTES.api[k]);
      this.pal[k] = '#' + this.ca.lerp(this.cb, b).getHexString();
    }
    return this.pal;
  }

  redraw() {
    const P = this.palette();
    const expr = this.expression;
    if (ASYMMETRIC_EXPRESSIONS.has(expr)) {
      this.drawSingleEye(this.ctxL, -1, P, expr);
      this.drawSingleEye(this.ctxR, 1, P, expr);
    } else {
      this.drawSingleEye(this.ctxL, 0, P, expr);
      this.ctxR.setTransform(1, 0, 0, 1, 0, 0);
      this.ctxR.clearRect(0, 0, this.size, this.size);
      this.ctxR.drawImage(this.canvasL, 0, 0);
    }
    this.textureL.needsUpdate = true;
    this.textureR.needsUpdate = true;
  }

  private drawSingleEye(ctx: CanvasRenderingContext2D, side: number, P: Palette, expr: string) {
    const S = this.size;
    const c = S * 0.5;
    const t = this.time;
    const b = this.skinBlend;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.clip();

    const useHappyBg =
      expr === 'happy' ||
      expr === 'cozy' ||
      expr === 'vibing' ||
      expr === 'music_bliss' ||
      expr === 'giggle' ||
      expr === 'yawn' ||
      (expr === 'peek' && side < 0);

    if (useHappyBg) {
      const hbg = ctx.createRadialGradient(c, c * 0.85, S * 0.06, c, c, c);
      hbg.addColorStop(0, P.happyBg0);
      hbg.addColorStop(1, P.happyBg1);
      ctx.fillStyle = hbg;
      ctx.fillRect(0, 0, S, S);

      if (expr === 'cozy') {
        this.drawCozyArc(ctx, S, c, P);
      } else if (expr === 'giggle' || expr === 'yawn' || (expr === 'peek' && side < 0)) {
        this.drawChevronEye(ctx, S, c, P, side < 0 ? -1 : 1, expr === 'yawn');
      } else {
        this.drawHappy(ctx, S, c, P, expr === 'vibing' || expr === 'music_bliss');
      }
    } else {
      const bg = ctx.createRadialGradient(c, c * 0.96, S * 0.04, c, c, c);
      bg.addColorStop(0, P.bg0);
      bg.addColorStop(1, P.bg1);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, S, S);

      if (expr === 'dizzy') {
        this.drawDizzySpiral(ctx, S, c, P, side < 0 ? -1 : 1, t);
      } else {
        this.drawIris(ctx, S, c, P, expr, t, b, side);
        this.drawLids(ctx, S, c, P, expr, side);
      }

      const vg = ctx.createRadialGradient(c, c, c * 0.88, c, c, c);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, b > 0.5 ? 'rgba(34,26,72,0.34)' : 'rgba(0,0,0,0.68)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, S, S);
    }

    ctx.restore();
  }

  private drawHappy(ctx: CanvasRenderingContext2D, S: number, c: number, P: Palette, rhythmic = false) {
    const sq = (1 - this.blink * 0.50) * (rhythmic ? 1 + this.pulse * 0.08 : 1);
    const isApi = this.skinBlend > 0.5;
    ctx.save();
    ctx.translate(c, c + (isApi ? S * 0.04 : S * 0.09));
    ctx.scale(1.10, sq);

    const drawCrescent = (outerR: number, innerR: number, yOff: number) => {
      ctx.beginPath();
      ctx.arc(0, yOff, outerR, Math.PI * 1.06, Math.PI * 1.94, false);
      ctx.arc(0, yOff + (outerR - innerR) * 0.88, innerR, Math.PI * 1.92, Math.PI * 1.08, true);
      ctx.closePath();
    };

    if (isApi) {
      ctx.shadowColor = rhythmic ? '#9333ea' : '#6d28d9';
      ctx.shadowBlur = S * 0.04;
      ctx.fillStyle = rhythmic ? '#581c87' : '#2a1654';
      drawCrescent(S * 0.40, S * 0.295, S * 0.145);
      ctx.fill();

      ctx.shadowBlur = S * 0.015;
      ctx.fillStyle = rhythmic ? '#e879f9' : '#9d6dff';
      drawCrescent(S * 0.382, S * 0.332, S * 0.148);
      ctx.fill();

      const bg = ctx.createRadialGradient(0, S * 0.28, 2, 0, S * 0.28, S * 0.26);
      bg.addColorStop(0, 'rgba(244,114,182,0.32)');
      bg.addColorStop(1, 'rgba(244,114,182,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(-S * 0.4, 0, S * 0.8, S * 0.45);
    } else {
      const outerCol = rhythmic ? '#2dd4bf' : P.mid;
      const coreCol = rhythmic ? '#e0f2fe' : '#cefaff';
      ctx.shadowColor = P.glow;
      ctx.shadowBlur = S * (rhythmic ? 0.09 : 0.075);
      ctx.fillStyle = outerCol;
      drawCrescent(S * 0.405, S * 0.315, S * 0.145);
      ctx.fill();

      ctx.shadowBlur = S * 0.020;
      ctx.fillStyle = coreCol;
      drawCrescent(S * 0.388, S * 0.335, S * 0.148);
      ctx.fill();
    }

    if (this.skinBlend > 0.35 || rhythmic) {
      const alpha = rhythmic ? 0.92 : Math.min(1, (this.skinBlend - 0.35) * 1.6);
      this.sparkle(ctx, S * 0.24, -S * 0.14, S * 0.072, isApi ? '#e8b638' : '#ffe27a', alpha, rhythmic ? Math.sin(this.time * 3) * 0.2 : 0);
    }
    ctx.restore();
  }

  private drawCozyArc(ctx: CanvasRenderingContext2D, S: number, c: number, P: Palette) {
    const isApi = this.skinBlend > 0.5;
    ctx.save();
    ctx.translate(c, c - S * 0.04);
    ctx.strokeStyle = isApi ? '#3b2468' : P.mid;
    ctx.shadowColor = isApi ? '#a78bfa' : P.glow;
    ctx.shadowBlur = S * 0.05;
    ctx.lineWidth = S * 0.075;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -S * 0.06, S * 0.30, Math.PI * 0.14, Math.PI * 0.86, false);
    ctx.stroke();

    ctx.strokeStyle = isApi ? '#c4b5fd' : '#e0faff';
    ctx.shadowBlur = S * 0.015;
    ctx.lineWidth = S * 0.030;
    ctx.stroke();
    ctx.restore();
  }

  private drawChevronEye(ctx: CanvasRenderingContext2D, S: number, c: number, P: Palette, side: number, softYawn = false) {
    const isApi = this.skinBlend > 0.5;
    ctx.save();
    ctx.translate(c, c + S * 0.02);
    const colOuter = isApi
      ? (softYawn ? '#4c2d82' : '#2a1654')
      : (softYawn ? '#38bdf8' : P.mid);
    const colInner = isApi ? '#b794f6' : '#e0faff';

    ctx.strokeStyle = colOuter;
    ctx.shadowColor = isApi ? '#7c3aed' : P.glow;
    ctx.shadowBlur = S * (isApi ? 0.045 : 0.07);
    ctx.lineWidth = S * 0.088;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const dir = side < 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(-dir * S * 0.20, -S * 0.16);
    ctx.lineTo(dir * S * 0.18, 0);
    ctx.lineTo(-dir * S * 0.20, S * 0.16);
    ctx.stroke();

    ctx.strokeStyle = colInner;
    ctx.shadowBlur = S * 0.018;
    ctx.lineWidth = S * 0.032;
    ctx.stroke();

    if (!softYawn && this.skinBlend > 0.35) {
      this.sparkle(ctx, -dir * S * 0.18, -S * 0.24, S * 0.064, '#e8b638', Math.min(1, (this.skinBlend - 0.35) * 1.6));
    }
    ctx.restore();
  }

  private drawDizzySpiral(ctx: CanvasRenderingContext2D, S: number, c: number, P: Palette, side: number, t: number) {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(t * 7.5 * (side || 1));
    ctx.strokeStyle = this.skinBlend > 0.5 ? '#c4b5fd' : P.mid;
    ctx.shadowColor = this.skinBlend > 0.5 ? '#a78bfa' : P.glow;
    ctx.shadowBlur = S * 0.06;
    ctx.lineWidth = S * 0.056;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.5; a += 0.18) {
      const r = S * 0.025 + a * S * 0.028;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = S * 0.018;
    ctx.stroke();
    ctx.restore();
  }

  private drawIris(ctx: CanvasRenderingContext2D, S: number, c: number, P: Palette, expr: string, t: number, b: number, side: number) {
    const sx = this.sacc.x * 0.14;
    const sy = this.sacc.y * 0.14;

    let extraLookX = 0;
    let extraLookY = 0;
    if (expr === 'thinking') { extraLookX = 0.38; extraLookY = 0.28; }
    else if (expr === 'shy') { extraLookX = side < 0 ? 0.24 : -0.24; extraLookY = -0.18; }
    else if (expr === 'curious') { extraLookX = 0.16; extraLookY = 0.08; }
    else if (expr === 'concerned') { extraLookY = -0.14; }

    const ox = THREE.MathUtils.clamp(this.lookX + sx + extraLookX, -1, 1) * S * 0.034;
    const oy = -THREE.MathUtils.clamp(this.lookY + sy + extraLookY, -1, 1) * S * 0.030;

    let R = S * 0.478;
    let pupil = THREE.MathUtils.lerp(0.55, 0.50, b);
    if (expr === 'surprised') { R = S * 0.486; pupil = 0.44; }
    else if (expr === 'focused' || expr === 'thinking') { R = S * 0.468; pupil = 0.48; }
    else if (expr === 'love') { pupil = 0.57; }
    else if (expr === 'sleepy') { R = S * 0.482; pupil = 0.49; }
    else if (expr === 'excited' || expr === 'starstruck') { R = S * 0.488 + this.pulse * S * 0.012; pupil = 0.53; }
    else if (expr === 'curious') { R = side < 0 ? S * 0.492 : S * 0.452; pupil = side < 0 ? 0.52 : 0.48; }
    else if (expr === 'concerned') { R = S * 0.472; pupil = 0.56; }
    else if (expr === 'proud' || expr === 'mischievous') { R = S * 0.470; pupil = 0.49; }

    const ix = c + ox;
    const iy = c + oy + (expr === 'sleepy' ? S * 0.036 : S * 0.014);

    let inner = P.inner, mid = P.mid, outer = P.outer, edge = P.edge, glow = P.glow;
    if (expr === 'rave') {
      const wave = 0.5 + 0.5 * Math.sin(t * 2.4);
      const h = b > 0.35
        ? THREE.MathUtils.lerp(192, 294, wave)
        : THREE.MathUtils.lerp(184, 300, wave);
      inner = `hsl(${h}, 92%, 84%)`;
      mid = `hsl(${(h + 18) % 360}, 88%, 64%)`;
      outer = `hsl(${(h + 36) % 360}, 80%, 44%)`;
      edge = `hsl(${(h + 50) % 360}, 74%, 18%)`;
      glow = mid;
    } else if (expr === 'excited' || expr === 'starstruck') {
      inner = '#fffbeb';
      mid = b > 0.5 ? '#fde047' : '#38e8ff';
      outer = b > 0.5 ? '#8b5cf6' : '#0284c7';
      glow = b > 0.5 ? '#fbbf24' : '#38bdf8';
    } else if (expr === 'shy') {
      inner = b > 0.5 ? '#ffe4e6' : '#a5f3fc';
      mid = b > 0.5 ? '#f472b6' : '#38bdf8';
    }

    const g = ctx.createRadialGradient(ix, iy + R * 0.20, R * 0.28, ix, iy, R);
    g.addColorStop(0.0, inner);
    g.addColorStop(0.46, mid);
    g.addColorStop(0.78, outer);
    g.addColorStop(1.0, edge);
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = S * 0.045;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ix, iy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const cg = ctx.createRadialGradient(ix, iy + R * 0.66, R * 0.04, ix, iy + R * 0.50, R * 0.54);
    cg.addColorStop(0, b > 0.5 ? '#ccf4ff' : '#cefaff');
    cg.addColorStop(0.40, b > 0.5 ? '#96e8ff' : inner);
    cg.addColorStop(0.76, b > 0.5 ? 'rgba(156,134,255,0.38)' : 'rgba(18,210,255,0.38)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(ix, iy, R * 0.94, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = expr === 'rave' ? inner : P.fiber;
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = S * 0.0055;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + (expr === 'rave' ? t * 1.4 : 0);
      const r0 = R * (pupil + 0.03), r1 = R * (0.90 - (i % 3) * 0.05);
      ctx.beginPath();
      ctx.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0);
      ctx.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();

    const topSh = ctx.createLinearGradient(0, iy - R, 0, iy + R * 0.24);
    topSh.addColorStop(0, b > 0.5 ? 'rgba(20,16,48,0.56)' : 'rgba(2,5,16,0.88)');
    topSh.addColorStop(0.50, b > 0.5 ? 'rgba(20,16,48,0.22)' : 'rgba(2,5,16,0.42)');
    topSh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topSh;
    ctx.beginPath();
    ctx.arc(ix, iy, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = edge;
    ctx.globalAlpha = b > 0.5 ? 0.76 : 0.94;
    ctx.lineWidth = S * 0.036;
    ctx.beginPath();
    ctx.arc(ix, iy, R * 0.96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const px = ix + ox * 0.08;
    const py = iy + oy * 0.08;
    const pr = R * pupil;
    const pg = ctx.createRadialGradient(px, py, pr * 0.72, px, py, pr);
    pg.addColorStop(0, b > 0.5 ? '#0b0820' : '#010205');
    pg.addColorStop(0.86, b > 0.5 ? '#120d30' : '#02040a');
    pg.addColorStop(1, b > 0.5 ? 'rgba(30,22,74,0.65)' : 'rgba(2,8,18,0.84)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    if (expr === 'love') {
      const beat = 1 + Math.sin(t * 6.5) * 0.07;
      this.heart(ctx, px, py + R * 0.02, R * 0.43 * beat, '#ffffff', b > 0.5 ? '#f472b6' : '#38bdf8');
      this.sparkle(ctx, ix + R * 0.38, iy - R * 0.34, R * 0.13, '#ffffff', 0.95);
    } else if (expr === 'starstruck' || expr === 'excited') {
      // Keep celebratory 4-point stars crisp & upright (tiny gentle shimmer tilt, NEVER rotating 45° into 'x x'!)
      const beat = 1 + Math.sin(t * 7.0) * 0.09;
      const sway = Math.sin(t * 3.5) * 0.10;
      this.sparkle(ctx, px, py, R * 0.48 * beat, '#ffffff', 0.98, sway);
      this.sparkle(ctx, px, py, R * 0.30 * beat, '#fde047', 0.95, -sway);
      this.sparkle(ctx, ix - R * 0.34, iy - R * 0.28, R * 0.16, '#ffffff', 0.95);
    } else if (expr === 'sleepy') {
      this.heart(ctx, ix - R * 0.16, iy + R * 0.23, R * 0.125, '#ffffff', P.glow);
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.beginPath();
      ctx.ellipse(ix + R * 0.24, iy + R * 0.18, R * 0.082, R * 0.056, -0.35, 0, Math.PI * 2);
      ctx.fill();
      if (b > 0.05) {
        this.sparkle(ctx, ix + R * 0.30, iy + R * 0.18, R * 0.14, '#ffe27a', Math.min(1, b * 1.2));
      }
    } else {
      ctx.save();
      ctx.translate(ix - R * 0.35, iy - R * 0.28);
      ctx.rotate(-0.62);
      const wg = ctx.createLinearGradient(0, -R * 0.12, 0, R * 0.12);
      wg.addColorStop(0, 'rgba(255,255,255,0.98)');
      wg.addColorStop(1, 'rgba(218,248,255,0.78)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.roundRect(-R * 0.21, -R * 0.082, R * 0.42, R * 0.16, R * 0.075);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = 'rgba(230,252,255,0.92)';
      ctx.beginPath();
      ctx.arc(ix + R * 0.30, iy + R * 0.30, R * 0.056, 0, Math.PI * 2);
      ctx.fill();

      if (expr === 'focused') {
        const syScan = ((t * 0.85) % 1) * S;
        const sg = ctx.createLinearGradient(0, syScan - S * 0.06, 0, syScan + S * 0.06);
        sg.addColorStop(0, 'rgba(52,211,153,0)');
        sg.addColorStop(0.5, 'rgba(110,231,183,0.38)');
        sg.addColorStop(1, 'rgba(52,211,153,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, syScan - S * 0.06, S, S * 0.12);
      } else if (expr === 'thinking') {
        const pulseDot = 0.55 + 0.45 * Math.sin(t * 5.2);
        this.sparkle(ctx, ix + R * 0.24, iy - R * 0.22, R * 0.14 * pulseDot, '#7dd3fc', 0.9, Math.sin(t * 2) * 0.14);
      }

      if (b > 0.02) {
        const tw = 0.88 + Math.sin(t * 3.2) * 0.12;
        ctx.save();
        ctx.globalAlpha = Math.min(1, b * 1.25);
        this.sparkle(ctx, ix + R * 0.30, iy - R * 0.22, R * 0.20 * tw, '#ffe484', 1, Math.sin(t * 1.4) * 0.12);
        ctx.restore();
      }
    }

    if (expr === 'shy') {
      const bx = side < 0 ? S * 0.24 : S * 0.76;
      const bg = ctx.createRadialGradient(bx, S * 0.80, 2, bx, S * 0.80, S * 0.22);
      bg.addColorStop(0, 'rgba(251,113,133,0.72)');
      bg.addColorStop(1, 'rgba(251,113,133,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, S * 0.55, S, S * 0.45);
    }
  }

  private drawLids(ctx: CanvasRenderingContext2D, S: number, c: number, P: Palette, expr: string, side: number) {
    let upper = Math.max(this.blink, 0.11);
    let lower = 0.05;
    let arch = 0.15;
    let slant = 0;

    if (expr === 'surprised' || expr === 'excited' || expr === 'starstruck') {
      upper = this.blink * 0.85; lower = 0.0; arch = 0.16;
    } else if (expr === 'focused') {
      upper = Math.max(this.blink, 0.34); lower = 0.12; arch = 0.07;
    } else if (expr === 'thinking') {
      upper = Math.max(this.blink, 0.30); lower = 0.08; arch = 0.08;
    } else if (expr === 'proud' || expr === 'mischievous') {
      upper = Math.max(this.blink, 0.36); lower = 0.14; arch = 0.12;
      if (expr === 'mischievous' && side !== 0) slant = side * -0.10;
    } else if (expr === 'concerned') {
      upper = Math.max(this.blink, 0.28); lower = 0.06; arch = 0.10;
      slant = (side || 1) * 0.14;
    } else if (expr === 'curious') {
      upper = Math.max(this.blink, side < 0 ? 0.06 : 0.22); lower = 0.05; arch = 0.16;
    } else if (expr === 'sleepy') {
      upper = Math.max(this.blink * 0.95, 0.54); lower = 0.16; arch = 0.175;
    } else if (expr === 'shy') {
      upper = Math.max(this.blink, 0.24); lower = 0.18; arch = 0.14;
    }

    if (lower > 0.01) {
      const ly = S * (1 - lower * 0.44);
      ctx.fillStyle = P.lid;
      ctx.beginPath();
      ctx.moveTo(0, S);
      ctx.lineTo(0, ly + S * 0.05);
      ctx.quadraticCurveTo(c, ly - S * 0.08, S, ly + S * 0.05);
      ctx.lineTo(S, S);
      ctx.closePath();
      ctx.fill();
    }

    if (upper > 0.01) {
      const uy = S * (upper * 0.94);
      const uyL = uy - slant * S;
      const uyR = uy + slant * S;
      const sh = ctx.createLinearGradient(0, uy - S * 0.04, 0, uy + S * 0.15);
      sh.addColorStop(0, 'rgba(0,0,0,0.72)');
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.fillRect(0, Math.min(uyL, uyR) - S * 0.04, S, S * 0.22);

      const lg = ctx.createLinearGradient(0, 0, 0, Math.max(uyL, uyR));
      lg.addColorStop(0, P.lidTop);
      lg.addColorStop(0.55, P.lid);
      lg.addColorStop(1, P.lid);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(S, 0);
      ctx.lineTo(S, uyR);
      ctx.quadraticCurveTo(c, uy - S * arch, 0, uyL);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = P.lidRim;
      ctx.lineWidth = S * 0.007;
      ctx.beginPath();
      ctx.moveTo(0, uyL);
      ctx.quadraticCurveTo(c, uy - S * arch, S, uyR);
      ctx.stroke();
    }
  }

  private heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, sz: number, fill: string, glow: string) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = fill;
    ctx.shadowColor = glow;
    ctx.shadowBlur = sz * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, sz * 0.58);
    ctx.bezierCurveTo(-sz * 0.95, sz * 0.05, -sz * 0.92, -sz * 0.8, 0, -sz * 0.25);
    ctx.bezierCurveTo(sz * 0.92, -sz * 0.8, sz * 0.95, sz * 0.05, 0, sz * 0.58);
    ctx.fill();
    ctx.restore();
  }

  private sparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, alpha = 1, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = r * 0.65;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.23;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  dispose() {
    this.textureL.dispose();
    this.textureR.dispose();
  }
}
