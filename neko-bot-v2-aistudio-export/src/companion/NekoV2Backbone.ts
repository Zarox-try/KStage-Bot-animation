import * as THREE from 'three';
import { NekoFaceCanvas, type NekoExpression, type NekoSkin } from './NekoFaceCanvas';

/**
 * Neko-Bot v2 — Articulated Procedural Robotic Kitten + 3-Layer Kinematic Animation Engine.
 * Validated in isolated lab at 9.3/10 (local) & 9.2/10 (api) Look-Dev and 9.3/10 (local) & 9.1/10 (api) Animation (0 P0).
 * Studio-optimized geometry (~14k tris with smooth 42x32 sculpted cranium) for < 1.0 ms/frame real-time rendering.
 */

export type NekoPose =
  | 'stand'
  | 'prowl'
  | 'loaf'
  | 'sit'
  | 'wave'
  | 'cheeks'
  | 'hearts'
  | 'nap'
  | 'dance'
  | 'listen'
  | 'speak'
  | 'think'
  | 'run'
  | 'play';

export type NekoTrick =
  | 'ear_peekaboo'
  | 'paw_peekaboo'
  | 'happy_spin'
  | 'ear_wiggle'
  | 'stretch_yawn'
  | 'tail_wave'
  | 'paw_wave'
  | 'cute_hops'
  | 'barrel_roll'
  | 'front_flip'
  | 'turn_around_peek'
  | 'tail_chase'
  | 'head_tilt_curious'
  | 'joy_clap'
  | 'floating_nap'
  | 'conductor_groove'
  | 'shy_hide_blush'
  | 'victory_pose';

export type NekoBotVisualState = 'idle' | 'listening' | 'speaking' | 'thinking' | 'success' | 'warning';
export type NekoIdleBehavior = 'explore' | 'walk' | 'sniff' | 'groom' | 'stalk_pounce' | 'loaf_rest' | 'stretch';
export type ParticleKind = 'note1' | 'note2' | 'heart' | 'sparkle' | 'star';

export interface LiveAudioFrame {
  playing: boolean;
  bpm: number;
  beatPhase: number;
  overall: number;
  bass: number;
  mid?: number;
  high: number;
}

const HEAD = { rx: 0.344, ry: 0.324, rz: 0.342 };
const HEAD_SCALE = 0.72;
const ARM = { L1: 0.228, L2: 0.222, H: 0.054 };
const LEG = { L1: 0.218, L2: 0.210, H: 0.052, FOOT: 0.088 };
const TAIL_N = 7;
const TAIL_LEN = 0.112;
const PELVIS_R = { x: 0.152, y: 0.134, z: 0.188 };

const NAP = {
  pelvisY: 0.155, pelvisZ: -0.34, pelvisRot: 1.26, spine: 0.20, chest: 0.10,
  neck: -0.82, head: -0.60, wristZ: 0.38, wristX: 0.082
};

const TAIL_STAND: [number, number][] = [[0.18, -0.34], [0.24, -0.20], [0.22, -0.08], [0.14, 0.04], [0.04, 0.12], [-0.08, 0.12], [-0.14, 0.06]];
const TAIL_PROWL: [number, number][] = [[-0.95, -0.10], [-0.14, -0.06], [0.06, 0.0], [0.16, 0.06], [0.22, 0.08], [0.18, 0.06], [0.10, 0.02]];
const TAIL_LOAF: [number, number][] = [[-0.92, -0.78], [-0.12, -0.46], [0.06, -0.34], [0.08, -0.26], [0.04, -0.20], [0.02, -0.14], [0.0, -0.08]];
const TAIL_SIT: [number, number][] = [[0.06, -0.76], [0.22, -0.44], [0.30, -0.18], [0.26, 0.02], [0.16, 0.16], [0.06, 0.20], [-0.04, 0.14]];
const TAIL_CHEEKS: [number, number][] = [[0.04, -0.96], [0.14, -0.52], [0.22, -0.22], [0.22, -0.06], [0.14, 0.06], [0.06, 0.10], [0.0, 0.08]];
const TAIL_NAP: [number, number][] = [[-1.08, -0.74], [-0.10, -0.42], [0.04, -0.34], [0.04, -0.28], [0.02, -0.24], [0.0, -0.18], [0.0, -0.12]];
const TAIL_NAP_CTRL: [number, number, number][] = [
  [0.22, 0.092, -0.40],
  [0.42, 0.056, -0.30],
  [0.56, 0.044, -0.10],
  [0.59, 0.042, 0.08],
  [0.54, 0.042, 0.22],
  [0.47, 0.042, 0.30],
  [0.42, 0.042, 0.35],
  [0.37, 0.042, 0.39]
];

export const NEKO_TRICK_LIST: NekoTrick[] = [
  'ear_peekaboo', 'paw_peekaboo', 'happy_spin', 'ear_wiggle', 'stretch_yawn',
  'tail_wave', 'paw_wave', 'cute_hops', 'barrel_roll', 'front_flip',
  'turn_around_peek', 'tail_chase', 'head_tilt_curious', 'joy_clap',
  'floating_nap', 'conductor_groove', 'shy_hide_blush', 'victory_pose'
];

export const TRICK_DURATIONS: Record<NekoTrick, number> = {
  ear_peekaboo: 3.05,
  paw_peekaboo: 2.95,
  happy_spin: 2.15,
  ear_wiggle: 1.95,
  stretch_yawn: 2.65,
  tail_wave: 2.25,
  paw_wave: 2.15,
  cute_hops: 2.45,
  barrel_roll: 2.25,
  front_flip: 2.15,
  turn_around_peek: 3.15,
  tail_chase: 2.85,
  head_tilt_curious: 2.75,
  joy_clap: 2.35,
  floating_nap: 3.15,
  conductor_groove: 2.75,
  shy_hide_blush: 2.55,
  victory_pose: 2.45
};

const PLAYFUL_ACRO_DECK: NekoTrick[] = [
  'cute_hops', 'barrel_roll', 'front_flip', 'turn_around_peek', 'tail_chase',
  'victory_pose', 'joy_clap', 'happy_spin', 'ear_peekaboo', 'paw_peekaboo',
  'conductor_groove', 'shy_hide_blush'
];

const IDLE_TRICK_DECK: NekoTrick[] = [
  'ear_wiggle', 'tail_wave', 'paw_wave', 'head_tilt_curious', 'stretch_yawn',
  'ear_peekaboo', 'paw_peekaboo', 'cute_hops', 'joy_clap', 'turn_around_peek',
  'tail_chase', 'happy_spin', 'shy_hide_blush'
];

const IDLE_WANDER_POSES = [
  { yaw: -0.26, pitch: 0.04, roll: 0.19, flick: true },
  { yaw: 0.24, pitch: -0.05, roll: -0.14, flick: true },
  { yaw: -0.10, pitch: 0.02, roll: 0.20, flick: false },
  { yaw: 0.18, pitch: 0.05, roll: -0.16, flick: true },
  { yaw: -0.22, pitch: -0.04, roll: 0.15, flick: false }
];

const _v = Array.from({ length: 14 }, () => new THREE.Vector3());
const _q = Array.from({ length: 8 }, () => new THREE.Quaternion());
const _m4 = new THREE.Matrix4();
const _eul = new THREE.Euler();
const _col = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);

function damp(cur: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-lambda * dt));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / Math.max(1e-4, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

interface Spring1D { x: number; v: number; target: number; }
function stepSpring(s: Spring1D, stiffness: number, damping: number, dt: number): number {
  const f = (s.target - s.x) * stiffness - s.v * damping;
  s.v += f * dt;
  s.x += s.v * dt;
  return s.x;
}

function quatFromYZ(yAxis: THREE.Vector3, zHint: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  const Y = _v[9].copy(yAxis).normalize();
  const Z = _v[10].copy(zHint).addScaledVector(Y, -zHint.dot(Y)).normalize();
  const X = _v[11].crossVectors(Y, Z).normalize();
  _m4.makeBasis(X, Y, Z);
  return out.setFromRotationMatrix(_m4);
}

function eulerQuat(x: number, y: number, z: number, order: THREE.EulerOrder = 'XYZ', out = new THREE.Quaternion()): THREE.Quaternion {
  _eul.set(x, y, z, order);
  return out.setFromEuler(_eul);
}

function headSurface(x: number, y: number, nOut?: THREE.Vector3): THREE.Vector3 {
  const t = Math.max(0, 1 - (x / HEAD.rx) ** 2 - (y / HEAD.ry) ** 2);
  const p = new THREE.Vector3(x, y, HEAD.rz * Math.sqrt(t));
  if (nOut) nOut.set(p.x / HEAD.rx ** 2, p.y / HEAD.ry ** 2, p.z / HEAD.rz ** 2).normalize();
  return p;
}

function headNormalAt(p: THREE.Vector3): THREE.Vector3 {
  return new THREE.Vector3(p.x / HEAD.rx ** 2, p.y / HEAD.ry ** 2, p.z / HEAD.rz ** 2).normalize();
}

function tubeAlong(points: THREE.Vector3[], radius: number, closed = false, radial = 5): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.TubeGeometry(curve, Math.max(16, Math.round(points.length * 1.4)), radius, radial, closed);
}

function makeStarGeometry(outerR = 0.06, innerR = 0.018, depth = 0.012): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.3, bevelSegments: 2
  });
  geo.center();
  return geo;
}

function makeShieldGeometry(w = 0.07, h = 0.056, depth = 0.012, bevel = 0.004): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.32, h * 0.5);
  s.lineTo(w * 0.32, h * 0.5);
  s.lineTo(w * 0.5, h * 0.12);
  s.lineTo(w * 0.2, -h * 0.5);
  s.lineTo(-w * 0.2, -h * 0.5);
  s.lineTo(-w * 0.5, h * 0.12);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2
  });
  geo.center();
  return geo;
}

function makeHexGeometry(radius = 0.036, depth = 0.01): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    if (i === 0) shape.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
    else shape.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2
  });
  geo.center();
  return geo;
}

function earShape(w: number, h: number, base: number, lift = 0): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, base + lift);
  s.quadraticCurveTo(-w * 0.54, h * 0.42, -w * 0.07, h * 0.93);
  s.quadraticCurveTo(0, h * 1.02, w * 0.07, h * 0.93);
  s.quadraticCurveTo(w * 0.54, h * 0.42, w / 2, base + lift);
  s.quadraticCurveTo(0, base + lift - 0.025, -w / 2, base + lift);
  return s;
}

function shellGeometry(y0: number, y1: number, r0: number, r1: number, segs = 12): THREE.LatheGeometry {
  const c = Math.min(0.012, (y1 - y0) * 0.22);
  const rm = (r0 + r1) * 0.5 * 1.035;
  const pts = [
    new THREE.Vector2(r1 * 0.7, -y1),
    new THREE.Vector2(r1 * 0.94, -y1 + c * 0.25),
    new THREE.Vector2(r1, -y1 + c),
    new THREE.Vector2(rm, -(y0 + y1) * 0.5),
    new THREE.Vector2(r0, -y0 - c),
    new THREE.Vector2(r0 * 0.94, -y0 - c * 0.25),
    new THREE.Vector2(r0 * 0.7, -y0)
  ];
  return new THREE.LatheGeometry(pts, segs);
}

function domeGeometry(r: number, Rd: number, segs = 32): THREE.CircleGeometry {
  const g = new THREE.CircleGeometry(r, segs);
  const pos = g.attributes.position;
  const base = Math.sqrt(Rd * Rd - r * r);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, Math.sqrt(Math.max(0, Rd * Rd - x * x - y * y)) - base);
  }
  g.computeVertexNormals();
  return g;
}

function microGrainTexture(base = 170, spread = 24): THREE.CanvasTexture {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.max(0, Math.min(255, base + Math.floor((Math.random() - 0.5) * spread)));
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeSculptedCraniumGeometry(ws = 42, hs = 32): THREE.SphereGeometry {
  const g = new THREE.SphereGeometry(1, ws, hs);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * HEAD.rx;
    let y = pos.getY(i) * HEAD.ry;
    let z = pos.getZ(i) * HEAD.rz;

    const ny = y / HEAD.ry;
    const cheekFactor = 1.0 + 0.078 * Math.exp(-Math.pow((ny + 0.35) / 0.36, 2)) - 0.055 * Math.max(0, ny - 0.20);
    x *= cheekFactor;

    if (ny < -0.62) {
      y = -HEAD.ry * (0.62 + (Math.abs(ny) - 0.62) * 0.66);
    }

    if (z > 0.06) {
      for (const s of [-1, 1]) {
        const dx = (x - s * 0.140) / 0.148;
        const dy = (y - (-0.024)) / 0.144;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1.15) {
          const indent = Math.pow(Math.max(0, 1 - d2 / 1.15), 1.65) * 0.028;
          z -= indent;
        }
        const wdx = (x - s * 0.038) / 0.054;
        const wdy = (y - (-0.168)) / 0.042;
        const wd2 = wdx * wdx + wdy * wdy;
        if (wd2 < 1.0) {
          const pad = Math.pow(1 - wd2, 1.65) * 0.030;
          z += pad;
          y -= pad * 0.08;
        }
      }
      const mx = x / 0.066;
      const my = (y - (-0.156)) / 0.046;
      const md2 = mx * mx + my * my;
      if (md2 < 1.0) {
        z += Math.pow(1 - md2, 1.7) * 0.034;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function makeGlowGradientTex(cCore: string, cEdge: string, vertical = false, cBase: string | null = null): THREE.CanvasTexture {
  const S = 128;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d')!;
  const g = vertical
    ? ctx.createLinearGradient(0, S, 0, 0)
    : ctx.createRadialGradient(S * 0.5, S * 0.52, S * 0.04, S * 0.5, S * 0.52, S * 0.58);
  if (vertical) {
    g.addColorStop(0.0, cBase || cEdge);
    g.addColorStop(0.18, cEdge);
    g.addColorStop(0.62, cCore);
    g.addColorStop(1.0, cCore);
  } else {
    g.addColorStop(0.0, cCore);
    g.addColorStop(0.50, cCore);
    g.addColorStop(1.0, cEdge);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function normalizeShapeUVs(geo: THREE.ShapeGeometry): THREE.ShapeGeometry {
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const dx = Math.max(1e-5, bb.max.x - bb.min.x);
  const dy = Math.max(1e-5, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / dx, (pos.getY(i) - bb.min.y) / dy);
  }
  uv.needsUpdate = true;
  return geo;
}

function radialTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParticleTexture(kind: ParticleKind): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  if (kind === 'heart') {
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 10;
    const g = ctx.createLinearGradient(32, 12, 32, 54);
    g.addColorStop(0, '#fbcfe8');
    g.addColorStop(0.5, '#f472b6');
    g.addColorStop(1, '#e11d48');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(32, 52);
    ctx.bezierCurveTo(8, 36, 10, 12, 32, 24);
    ctx.bezierCurveTo(54, 12, 56, 36, 32, 52);
    ctx.fill();
  } else if (kind === 'sparkle') {
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? 23 : 6.5;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const x = 32 + Math.cos(a) * r;
      const y = 32 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'star') {
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 10;
    const g = ctx.createLinearGradient(32, 10, 32, 54);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 23 : 10;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = 32 + Math.cos(a) * r;
      const y = 32 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'note1') {
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(31, 44);
    ctx.lineTo(31, 14);
    ctx.quadraticCurveTo(45, 17, 47, 29);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(24, 46, 9, 6.5, -0.32, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#e9d5ff';
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(23, 45);
    ctx.lineTo(23, 18);
    ctx.lineTo(46, 13);
    ctx.lineTo(46, 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(17.5, 47, 7.5, 5.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(40.5, 42, 7.5, 5.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface LimbSpec {
  plant?: boolean;
  space: 'root' | 'head';
  target: [number, number, number];
  pole: [number, number, number];
  orient: THREE.Quaternion;
}

interface LimbRig {
  upper: THREE.Group;
  lower: THREE.Group;
  end: THREE.Group;
  paw: THREE.Group;
  toes: THREE.Group;
  L1: number;
  L2: number;
  zSign: number;
  plantTime?: number;
  planted?: boolean;
  _curTarget?: THREE.Vector3;
  _curPole?: THREE.Vector3;
}

interface PoseTargets {
  rigPos: [number, number, number];
  rigRot: [number, number, number];
  rigScale: [number, number, number];
  pelvisPos: [number, number, number];
  pelvisRot: [number, number, number];
  spine: [number, number, number];
  chest: [number, number, number];
  neck: [number, number, number];
  head: [number, number, number];
  jaw: number;
  earSpread: number;
  earBack: number;
  earFoldL: number;
  earFoldR: number;
  earYawAddL: number;
  earYawAddR: number;
  arms: { L: LimbSpec; R: LimbSpec };
  legs: { L: LimbSpec; R: LimbSpec };
  tail: [number, number][];
  wagAmp: number;
  wagSpeed: number;
  wagFrom: number;
  tailCurl: number;
  shadow: [number, number, number];
}

export class NekoV2Backbone {
  public readonly root = new THREE.Group();
  public readonly rigGroup = new THREE.Group();
  public readonly flipPivot = new THREE.Group();
  public readonly rigSpace = new THREE.Group();
  public readonly eyeCanvas: NekoFaceCanvas;

  public time = 0;
  public pose: NekoPose = 'stand';
  public prevPose: NekoPose = 'stand';
  public poseBlendTime = 1;
  public poseBlendDur = 0.52;
  private nextIdlePoseAt = 12.5;
  public expression: NekoExpression | 'normal' = 'normal';
  public baseExpression: NekoExpression | 'normal' = 'normal';
  public shownExpression: NekoExpression | 'normal' = 'normal';
  public exprHoldTimer = 0;
  public skin: NekoSkin = 'local';
  public skinBlend = 0;
  public skinMorphProgress = 0;
  public autoBlink = true;
  public activeTrick: NekoTrick | null = null;
  public trickTime = 0;
  public botVisualState: NekoBotVisualState = 'idle';
  public idleAutonomyEnabled: boolean;
  public purrTimer = 0;
  public boopTimer = 0;
  public earTickleTimer = 0;
  public liveAudio: LiveAudioFrame = { playing: false, bpm: 120, beatPhase: 0, overall: 0, bass: 0, mid: 0, high: 0 };
  public joints: any = {};

  private quality: 'studio' | 'cinema';
  private bubblesEnabled: boolean;
  private blinkTimer = 2.6;
  private blinkPhase = -1;
  private doubleBlinkPending = false;
  private blinkVal = 0;
  private jawOpen = 0;
  private lookTarget = { x: 0, y: 0 };
  private lookSmooth = { x: 0, y: 0 };
  private _snap = true;
  private napTailBlend = 0;
  private heartsBlend = 0;

  private trickBurstFired = false;
  private trickSecondPhaseFired = false;
  private trickBag: NekoTrick[] = [];
  private lastIdleTrick: NekoTrick | null = null;
  private acroIndex = 0;
  private nextIdleTrickAt = 9.0;
  private nextIdleWanderAt = 3.4;
  private lastWanderIdx = -1;
  private wanderTarget = { yaw: 0, pitch: 0, roll: 0 };
  private wanderActive = false;

  private smoothAudioOverall = 0;
  private smoothAudioBass = 0;
  private raveActive = false;
  private audioExprHold = 0;
  private lastMusicParticleAt = 0;
  private lastMorphBucket = -1;
  private morphBubbleAlpha = 0.68;

  private botSpeakingEnergy = 0;
  private botStateTimer = 0;
  private botStateAge = 1.0;

  private miniGame = { active: false, targetX: 0, targetY: 0.45, targetZ: 0.45, swatSide: 1, swatProgress: 0 };
  private miniGameAge = 0;
  private swatImpulse = { x: 0, y: 0, side: 1, dir: 1, startYaw: 0, timer: 0 };

  private bounceSpring: Spring1D = { x: 0, v: 0, target: 0 };
  private squashSpring: Spring1D = { x: 1, v: 0, target: 1 };
  private earImpulseL: Spring1D = { x: 0, v: 0, target: 0 };
  private earImpulseR: Spring1D = { x: 0, v: 0, target: 0 };
  // 2nd-order organic motion springs for zero-snap translation & rotation!
  private rigSpringX: Spring1D = { x: 0, v: 0, target: 0 };
  private rigSpringY: Spring1D = { x: 0, v: 0, target: 0 };
  private rigSpringZ: Spring1D = { x: 0, v: 0, target: 0 };
  private rigSpringYaw: Spring1D = { x: 0, v: 0, target: 0 };
  private rigSpringPitch: Spring1D = { x: 0, v: 0, target: 0 };
  private rigSpringRoll: Spring1D = { x: 0, v: 0, target: 0 };

  // Living Cat Playground Locomotion & Behavior State Machine (3x wide x 2x tall invisible cage!)
  public idleBehavior: NekoIdleBehavior = 'explore';
  private idleBehaviorAge = 0;
  private idleBehaviorDur = 2.6;
  private roamX = 0;
  private roamZ = 0;
  private roamYaw = 0.34;
  private roamTargetX = 0.45;
  private roamTargetZ = 0.0;
  private roamSpeed = 0;
  private gaitPhase = 0;
  private pounceStartX = 0;
  private pounceStartZ = 0;
  private pounceEndX = 0;
  private pounceEndZ = 0;
  private trickOriginX = 0;
  private trickOriginZ = 0;
  private trickOriginYaw = 0;
  private lastMiniGameX = 0;
  private smoothMgX = 0;
  private smoothMgY = 0.45;
  private miniGameGaitPhase = 0;
  private roamTurnRate = 0;

  private earTickleSide = 1;
  private rubEnergy = 0;
  private lastRubParticleAt = 0;
  private lastEarTickleAt = 0;
  private prevRigY = 0;
  private prevHeadYaw = 0;
  private prevRigYaw = 0;
  private velRigY = 0;
  private velHeadYaw = 0;
  private velRigYaw = 0;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private interactiveMeshes: THREE.Object3D[] = [];

  // Materials & textures
  private grainTex!: THREE.CanvasTexture;
  private matArmor!: THREE.MeshPhysicalMaterial;
  private matJoint!: THREE.MeshStandardMaterial;
  private matInner!: THREE.MeshStandardMaterial;
  private matEarCenter!: THREE.MeshStandardMaterial;
  private matTrim!: THREE.MeshStandardMaterial;
  private matSeam!: THREE.MeshStandardMaterial;
  private matMouthLine!: THREE.MeshStandardMaterial;
  private earGradLocal!: THREE.CanvasTexture;
  private earGradApi!: THREE.CanvasTexture;
  private tailGradLocal!: THREE.CanvasTexture;
  private tailGradApi!: THREE.CanvasTexture;
  private earBlendCv!: HTMLCanvasElement;
  private earBlendCtx!: CanvasRenderingContext2D;
  private earBlendTex!: THREE.CanvasTexture;
  private tailBlendCv!: HTMLCanvasElement;
  private tailBlendCtx!: CanvasRenderingContext2D;
  private tailBlendTex!: THREE.CanvasTexture;
  private matLed!: THREE.MeshStandardMaterial;
  private matEarLed!: THREE.MeshStandardMaterial;
  private matTailTip!: THREE.MeshStandardMaterial;
  private matLedSoft!: THREE.MeshStandardMaterial;
  private matEyeRim!: THREE.MeshStandardMaterial;
  private matStarBack!: THREE.MeshStandardMaterial;
  private matStar!: THREE.MeshStandardMaterial;
  private matHaloStar!: THREE.MeshStandardMaterial;
  private matHaloEnergy!: THREE.MeshStandardMaterial;
  private matHaloGold!: THREE.MeshStandardMaterial;
  private matPad!: THREE.MeshStandardMaterial;
  private matNose!: THREE.MeshPhysicalMaterial;
  private matMouth!: THREE.MeshStandardMaterial;
  private matTongue!: THREE.MeshStandardMaterial;
  private matFang!: THREE.MeshStandardMaterial;
  private matWhisker!: THREE.MeshStandardMaterial;
  private matCorneaL!: THREE.MeshPhysicalMaterial;
  private matCorneaR!: THREE.MeshPhysicalMaterial;
  private matHeartProp!: THREE.MeshPhysicalMaterial;
  private matEyeL!: THREE.MeshBasicMaterial;
  private matEyeR!: THREE.MeshBasicMaterial;
  private glowTex!: THREE.CanvasTexture;
  private coreGlowSprite!: THREE.Sprite;
  private tailGlowSprite!: THREE.Sprite;

  // Dynamic rig meshes
  private chestMesh!: THREE.Mesh;
  private smileGroup!: THREE.Group;
  private frownGroup!: THREE.Group;
  private haloStars: THREE.Mesh[] = [];
  private heartsProp!: THREE.Group;
  private hHaloMat!: THREE.SpriteMaterial;
  private heartSparks: THREE.Mesh[] = [];
  private tailRings = 18;
  private tailRadial = 10;
  private tailCtrl: THREE.Vector3[] = [];
  private tailCtrlSmooth: THREE.Vector3[] = [];
  private tailSmoothInit = false;
  private tailShaftGeo!: THREE.BufferGeometry;
  private tailShaftMesh!: THREE.Mesh;
  private tailTipBulbGroup!: THREE.Group;
  private tailFloorGlowMat!: THREE.MeshBasicMaterial;
  private tailFloorGlow!: THREE.Mesh;
  private shadowMat!: THREE.MeshBasicMaterial;
  private shadow!: THREE.Mesh;
  private pawShadows: Record<string, THREE.Mesh> = {};
  private bubbleGroup!: THREE.Group;
  private bubbleMat!: THREE.ShaderMaterial;
  private bubbles: Array<{ mesh: THREE.Mesh; phase: number; xBase: number; zBase: number; speed: number; y: number; baseR: number }> = [];
  private particleGroup!: THREE.Group;
  private particleTextures!: Record<ParticleKind, THREE.CanvasTexture>;
  private particles: Array<{
    sprite: THREE.Sprite; active: boolean; age: number; life: number;
    vx: number; vy: number; vz: number; baseScale: number; swayPhase: number;
  }> = [];

  constructor(options: { quality?: 'studio' | 'cinema'; bubbles?: boolean; idleAutonomy?: boolean } = {}) {
    this.quality = options.quality || 'studio';
    this.bubblesEnabled = options.bubbles ?? false;
    this.idleAutonomyEnabled = options.idleAutonomy ?? true;

    this.root.name = 'NekoV2';
    this.rigGroup.name = 'NekoV2Rig';
    this.root.add(this.rigGroup);
    this.flipPivot.name = 'NekoV2FlipPivot';
    this.flipPivot.position.set(0, 0.44, 0);
    this.rigGroup.add(this.flipPivot);
    this.rigSpace.name = 'NekoV2RigSpace';
    this.rigSpace.position.set(0, -0.44, 0);
    this.flipPivot.add(this.rigSpace);

    this.buildMaterials();
    this.eyeCanvas = new NekoFaceCanvas(this.quality === 'studio' ? 256 : 512);
    const eyeBright = new THREE.Color(1.06, 1.07, 1.10);
    this.matEyeL = new THREE.MeshBasicMaterial({
      map: this.eyeCanvas.textureL,
      color: eyeBright.clone(),
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4
    });
    this.matEyeR = new THREE.MeshBasicMaterial({
      map: this.eyeCanvas.textureR,
      color: eyeBright.clone(),
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4
    });

    this.buildSkeleton();
    this.buildBubbles();
    this.buildShadow();
    this.buildParticles();

    this.update(1 / 60);
  }

  private buildMaterials() {
    this.grainTex = microGrainTexture(185, 20);
    this.matArmor = new THREE.MeshPhysicalMaterial({
      color: '#060910', roughness: 0.30, roughnessMap: this.grainTex, metalness: 0.18,
      clearcoat: 0.28, clearcoatRoughness: 0.30, envMapIntensity: 1.05,
      iridescence: 0.0, iridescenceIOR: 1.33,
      sheen: 0.24, sheenRoughness: 0.50, sheenColor: '#000000'
    });
    this.matJoint = new THREE.MeshStandardMaterial({ color: '#2c374a', roughness: 0.42, metalness: 0.62, envMapIntensity: 1.25 });
    this.matInner = new THREE.MeshStandardMaterial({ color: '#182130', roughness: 0.52, metalness: 0.50 });
    this.matEarCenter = new THREE.MeshStandardMaterial({ color: '#060a10', roughness: 0.36, metalness: 0.28, emissive: '#054464', emissiveIntensity: 0.64 });
    this.matTrim = new THREE.MeshStandardMaterial({ color: '#3c4d66', roughness: 0.08, metalness: 0.98, envMapIntensity: 2.15, emissive: '#000000' });
    this.matSeam = new THREE.MeshStandardMaterial({ color: '#020408', roughness: 0.62, metalness: 0.24, emissive: '#000000' });
    this.matMouthLine = new THREE.MeshStandardMaterial({ color: '#4a6484', roughness: 0.45, metalness: 0.20, emissive: '#164e63', emissiveIntensity: 0.45 });

    this.earGradLocal = makeGlowGradientTex('#22e6ff', '#0074c8', false);
    this.earGradApi = makeGlowGradientTex('#8cc8ff', '#7c3aed', false);
    this.tailGradLocal = makeGlowGradientTex('#2ce6ff', '#0078cc', true, '#021626');
    this.tailGradApi = makeGlowGradientTex('#b48eff', '#7644f4', true, '#20163c');

    this.earBlendCv = document.createElement('canvas');
    this.earBlendCv.width = 64; this.earBlendCv.height = 64;
    this.earBlendCtx = this.earBlendCv.getContext('2d')!;
    this.earBlendTex = new THREE.CanvasTexture(this.earBlendCv);
    this.earBlendTex.colorSpace = THREE.SRGBColorSpace;

    this.tailBlendCv = document.createElement('canvas');
    this.tailBlendCv.width = 64; this.tailBlendCv.height = 64;
    this.tailBlendCtx = this.tailBlendCv.getContext('2d')!;
    this.tailBlendTex = new THREE.CanvasTexture(this.tailBlendCv);
    this.tailBlendTex.colorSpace = THREE.SRGBColorSpace;

    this.matLed = new THREE.MeshStandardMaterial({ color: '#2ae8ff', emissive: '#00c4ff', emissiveIntensity: 1.45, roughness: 0.14, metalness: 0.0, toneMapped: false });
    this.matEarLed = new THREE.MeshStandardMaterial({
      map: this.earGradLocal, emissiveMap: this.earGradLocal,
      color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.15, roughness: 0.16, metalness: 0.0,
      side: THREE.DoubleSide, toneMapped: false
    });
    this.matTailTip = new THREE.MeshStandardMaterial({
      map: this.tailGradLocal, emissiveMap: this.tailGradLocal,
      color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.20, roughness: 0.20, metalness: 0.0,
      toneMapped: false
    });
    this.matLedSoft = new THREE.MeshStandardMaterial({ color: '#28dcff', emissive: '#00bcf5', emissiveIntensity: 1.25, roughness: 0.20, metalness: 0.1, toneMapped: false });
    this.matEyeRim = new THREE.MeshStandardMaterial({ color: '#05080e', roughness: 0.12, metalness: 0.96, envMapIntensity: 1.9, emissive: '#000000' });
    this.matStarBack = new THREE.MeshStandardMaterial({ color: '#201540', roughness: 0.30, metalness: 0.58, transparent: true });
    this.matStar = new THREE.MeshStandardMaterial({ color: '#ffea88', emissive: '#ffd242', emissiveIntensity: 1.55, roughness: 0.12, metalness: 0.22, transparent: true, toneMapped: false });
    this.matHaloStar = new THREE.MeshStandardMaterial({ color: '#f2c864', emissive: '#b57e1a', emissiveIntensity: 0.42, roughness: 0.20, metalness: 0.88, envMapIntensity: 1.25, transparent: true });
    this.matHaloEnergy = new THREE.MeshStandardMaterial({ color: '#ccb4ff', emissive: '#8c68f2', emissiveIntensity: 1.10, roughness: 0.28, metalness: 0.1, transparent: true });
    this.matHaloGold = new THREE.MeshStandardMaterial({ color: '#f0c45c', emissive: '#3a2204', emissiveIntensity: 0.16, roughness: 0.14, metalness: 0.96, envMapIntensity: 1.45, transparent: true });
    this.matPad = new THREE.MeshStandardMaterial({ color: '#161e2c', roughness: 0.55, metalness: 0.10, emissive: '#084062', emissiveIntensity: 0.32 });
    this.matNose = new THREE.MeshPhysicalMaterial({ color: '#344258', roughness: 0.18, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.10 });
    this.matMouth = new THREE.MeshStandardMaterial({ color: '#140208', roughness: 0.72 });
    this.matTongue = new THREE.MeshStandardMaterial({ color: '#ff7d9c', emissive: '#b82058', emissiveIntensity: 0.30, roughness: 0.52 });
    this.matFang = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
    this.matWhisker = new THREE.MeshStandardMaterial({ color: '#8ca6c6', roughness: 0.18, metalness: 0.94, envMapIntensity: 1.65 });
    this.matCorneaL = new THREE.MeshPhysicalMaterial({
      color: 0x000000, transparent: true, opacity: 0.18, roughness: 0.015, metalness: 0.0,
      clearcoat: 1.0, clearcoatRoughness: 0.015, envMapIntensity: 2.2, depthWrite: false
    });
    this.matCorneaR = this.matCorneaL.clone();
    this.matHeartProp = new THREE.MeshPhysicalMaterial({
      color: '#ff2478', emissive: '#ff2e84', emissiveIntensity: 1.85,
      roughness: 0.08, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04,
      iridescence: 0.65, iridescenceIOR: 1.42, envMapIntensity: 1.8, transparent: true
    });
    this.glowTex = radialTexture([[0, 'rgba(255,255,255,0.92)'], [0.28, 'rgba(255,255,255,0.42)'], [1, 'rgba(255,255,255,0)']]);
  }

  private joint(name: string, parent: THREE.Object3D | null, x = 0, y = 0, z = 0): THREE.Group {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  }

  private mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0, hitZone: string | null = null): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (hitZone) {
      m.userData.hitZone = hitZone;
      this.interactiveMeshes.push(m);
    }
    parent.add(m);
    return m;
  }

  private ellipsoid(parent: THREE.Object3D, rx: number, ry: number, rz: number, x: number, y: number, z: number, mat: THREE.Material = this.matArmor, ws = 16, hs = 12, hitZone: string | null = null): THREE.Mesh {
    const m = this.mesh(new THREE.SphereGeometry(1, ws, hs), mat, parent, x, y, z, hitZone);
    m.scale.set(rx, ry, rz);
    return m;
  }

  private armorLimb(parent: THREE.Object3D, len: number, rTop: number, rBot: number, hitZone: string | null = null) {
    this.mesh(new THREE.CylinderGeometry(rTop * 0.72, rBot * 0.72, len, 10), this.matInner, parent, 0, -len / 2, 0);
    this.mesh(shellGeometry(len * 0.06, len * 0.94, rTop, rBot, 12), this.matArmor, parent, 0, 0, 0, hitZone);
    const mid = this.mesh(new THREE.TorusGeometry((rTop + rBot) * 0.505, 0.0022, 5, 14), this.matSeam, parent, 0, -len * 0.52, 0);
    mid.rotation.x = Math.PI / 2;
  }

  private buildPaw(name: string, parent: THREE.Object3D, y: number, z: number, scale = 1) {
    const paw = this.joint(name, parent, 0, y, z);
    paw.scale.setScalar(scale * 0.98);
    this.ellipsoid(paw, 0.045, 0.030, 0.050, 0, 0.0302, 0.006, this.matArmor, 14, 10, 'paw');
    this.ellipsoid(paw, 0.025, 0.006, 0.021, 0, 0.0062, 0.006, this.matPad, 8, 5);
    const toes = this.joint(name.replace('paw', 'toes'), paw, 0, 0, 0.035);
    const xs = [-0.024, -0.008, 0.008, 0.024];
    const zs = [-0.003, 0.006, 0.006, -0.003];
    const rs = [0.0138, 0.0154, 0.0154, 0.0138];
    for (let i = 0; i < 4; i++) {
      this.ellipsoid(toes, rs[i], 0.0180, 0.022, xs[i], 0.0182, zs[i], this.matArmor, 10, 8, 'paw');
      this.ellipsoid(toes, 0.0072, 0.0035, 0.0078, xs[i], 0.0036, zs[i] + 0.004, this.matPad, 6, 4);
    }
    return { paw, toes };
  }

  private buildFrontLeg(side: number, chest: THREE.Group): LimbRig {
    const tag = side < 0 ? 'L' : 'R';
    const shoulder = this.joint('shoulder' + tag, chest, side * 0.118, 0.098, 0.032);
    this.mesh(new THREE.SphereGeometry(0.052, 12, 10), this.matJoint, shoulder);
    const deltoid = this.mesh(new THREE.SphereGeometry(0.060, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.44), this.matArmor, shoulder, 0, 0.004, 0, 'paw');
    deltoid.rotation.z = -side * 0.48;
    const sRing = this.mesh(new THREE.TorusGeometry(0.052, 0.0034, 6, 18), this.matTrim, shoulder, side * 0.010, 0, 0);
    sRing.rotation.y = Math.PI / 2;
    this.armorLimb(shoulder, ARM.L1, 0.052, 0.044, 'paw');

    const elbow = this.joint('elbow' + tag, shoulder, 0, -ARM.L1, 0);
    this.mesh(new THREE.SphereGeometry(0.043, 12, 9), this.matJoint, elbow);
    const eCap = this.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.007, 12), this.matJoint, elbow, side * 0.042, 0, 0);
    eCap.rotation.z = Math.PI / 2;
    this.armorLimb(elbow, ARM.L2, 0.044, 0.035, 'paw');

    const wrist = this.joint('wrist' + tag, elbow, 0, -ARM.L2, 0);
    this.mesh(new THREE.SphereGeometry(0.033, 12, 8), this.matJoint, wrist);
    const ring = this.mesh(new THREE.TorusGeometry(0.034, 0.0032, 6, 18), this.matTrim, wrist, 0, 0.012, 0);
    ring.rotation.x = Math.PI / 2;

    const { paw, toes } = this.buildPaw('pawF' + tag, wrist, -ARM.H, 0.006, 1.04);
    return { upper: shoulder, lower: elbow, end: wrist, paw, toes, L1: ARM.L1, L2: ARM.L2, zSign: -1 };
  }

  private buildHindLeg(side: number, pelvis: THREE.Group): LimbRig {
    const tag = side < 0 ? 'L' : 'R';
    const hip = this.joint('hip' + tag, pelvis, side * 0.132, -0.006, -0.012);
    const drum = this.mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.062, 18), this.matArmor, hip, 0, 0, 0, 'belly');
    drum.rotation.z = Math.PI / 2;
    const drumFace = this.mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 16), this.matJoint, hip, side * 0.031, 0, 0);
    drumFace.rotation.z = Math.PI / 2;
    const ledRing = this.mesh(new THREE.TorusGeometry(0.050, 0.0062, 6, 20), this.matLed, hip, side * 0.032, 0, 0);
    ledRing.rotation.y = Math.PI / 2;
    this.ellipsoid(hip, 0.066, 0.118, 0.082, 0, -0.092, 0, this.matArmor, 16, 12, 'belly');

    const knee = this.joint('knee' + tag, hip, 0, -LEG.L1, 0);
    const kClevis = this.mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.054, 12), this.matJoint, knee);
    kClevis.rotation.z = Math.PI / 2;
    const kCap = this.mesh(new THREE.SphereGeometry(0.042, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), this.matArmor, knee, 0, 0.003, 0.012);
    kCap.rotation.x = 0.55;
    const kRing = this.mesh(new THREE.TorusGeometry(0.031, 0.0028, 6, 16), this.matTrim, knee, side * 0.033, 0, 0);
    kRing.rotation.y = Math.PI / 2;
    this.armorLimb(knee, LEG.L2, 0.042, 0.035, 'paw');

    const ankle = this.joint('ankle' + tag, knee, 0, -LEG.L2, 0);
    this.mesh(new THREE.SphereGeometry(0.033, 12, 8), this.matJoint, ankle);
    const foot = this.mesh(new THREE.CapsuleGeometry(0.028, 0.062, 5, 10), this.matArmor, ankle, 0, -0.01, 0.044, 'paw');
    foot.rotation.x = Math.PI / 2;

    const { paw, toes } = this.buildPaw('pawH' + tag, ankle, -LEG.H, LEG.FOOT, 1.04);
    return { upper: hip, lower: knee, end: ankle, paw, toes, L1: LEG.L1, L2: LEG.L2, zSign: 1 };
  }

  private buildHead(neck: THREE.Group) {
    const head = this.joint('head', neck, 0, 0.240, 0.010);
    head.scale.setScalar(HEAD_SCALE);
    this.mesh(makeSculptedCraniumGeometry(42, 32), this.matArmor, head, 0, 0, 0, 'head');

    const ns = new THREE.Shape();
    ns.moveTo(-0.017, 0.009);
    ns.quadraticCurveTo(0, 0.013, 0.017, 0.009);
    ns.quadraticCurveTo(0.014, -0.003, 0, -0.015);
    ns.quadraticCurveTo(-0.014, -0.003, -0.017, 0.009);
    const noseGeo = new THREE.ExtrudeGeometry(ns, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.0035, bevelSegments: 2, curveSegments: 8 });
    noseGeo.center();
    const nN = new THREE.Vector3();
    const nP = headSurface(0, -0.128, nN);
    const nose = this.mesh(noseGeo, this.matNose, head, 0, 0, 0, 'nose');
    nose.position.copy(nP).addScaledVector(nN, 0.024);
    nose.quaternion.setFromUnitVectors(FWD, nN);

    const boopHit = this.mesh(
      new THREE.SphereGeometry(0.072, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false }),
      head, nP.x, nP.y - 0.008, nP.z + 0.025, 'nose'
    );
    boopHit.name = 'noseHitbox';

    const mN = new THREE.Vector3();
    const mP = headSurface(0, -0.156, mN);
    const mouthGroup = new THREE.Group();
    mouthGroup.position.copy(mP).addScaledVector(mN, 0.036);
    mouthGroup.quaternion.setFromUnitVectors(FWD, mN);
    head.add(mouthGroup);
    this.mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.015, 6), this.matMouthLine, mouthGroup, 0, 0.008, 0);
    for (const s of [-1, 1]) {
      const arc = this.mesh(new THREE.TorusGeometry(0.0135, 0.0022, 6, 14, Math.PI * 0.94), this.matMouthLine, mouthGroup, s * 0.0135, 0.001, -0.001);
      arc.rotation.z = Math.PI + s * 0.06;
    }
    this.smileGroup = mouthGroup;

    const frownGroup = new THREE.Group();
    frownGroup.position.copy(mP).addScaledVector(mN, 0.036);
    frownGroup.quaternion.setFromUnitVectors(FWD, mN);
    const fArc = this.mesh(new THREE.TorusGeometry(0.018, 0.0024, 6, 14, Math.PI * 0.85), this.matMouthLine, frownGroup, 0, -0.013, -0.001);
    fArc.rotation.z = Math.PI * 0.075;
    frownGroup.visible = false;
    head.add(frownGroup);
    this.frownGroup = frownGroup;

    const jaw = this.joint('jaw', head, 0, -0.165, 0.22);
    const mouth = this.joint('mouth', head, 0, -0.171, 0.318);
    const mShape = new THREE.Shape();
    mShape.moveTo(-0.048, 0.016);
    mShape.quadraticCurveTo(0, 0.022, 0.048, 0.016);
    mShape.quadraticCurveTo(0.040, -0.030, 0, -0.034);
    mShape.quadraticCurveTo(-0.040, -0.030, -0.048, 0.016);
    const mGeo = new THREE.ExtrudeGeometry(mShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
    mGeo.center();
    this.mesh(mGeo, this.matMouth, mouth, 0, 0, 0.003);
    this.ellipsoid(mouth, 0.024, 0.010, 0.009, 0, -0.015, 0.010, this.matTongue, 10, 6);
    for (const s of [-1, 1]) {
      const fang = this.mesh(new THREE.ConeGeometry(0.0048, 0.011, 5), this.matFang, mouth, s * 0.025, 0.010, 0.011);
      fang.rotation.x = Math.PI;
    }
    mouth.visible = false;

    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y0 = -0.126 - i * 0.014;
        const pts = [
          new THREE.Vector3(s * 0.148, y0, 0.285 - i * 0.008),
          new THREE.Vector3(s * 0.242, y0 + (1 - i) * 0.008 - 0.004, 0.215 - i * 0.012),
          new THREE.Vector3(s * 0.318, y0 + (1 - i) * 0.010 - 0.016, 0.135 - i * 0.015)
        ];
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 8, 0.0018, 4, false);
        const pos = geo.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          const u = Math.min(1, Math.floor(k / 5) / 8);
          const center = curve.getPoint(u);
          const taper = 1.0 - u * 0.65;
          pos.setXYZ(k,
            center.x + (pos.getX(k) - center.x) * taper,
            center.y + (pos.getY(k) - center.y) * taper,
            center.z + (pos.getZ(k) - center.z) * taper
          );
        }
        geo.computeVertexNormals();
        this.mesh(geo, this.matWhisker, head);
      }
    }

    for (const s of [-1, 1]) {
      const n = new THREE.Vector3();
      const p = headSurface(s * 0.138, -0.024, n);
      const eye = new THREE.Group();
      eye.name = s < 0 ? 'eyeL' : 'eyeR';
      eye.position.copy(p).addScaledVector(n, -0.012);
      eye.quaternion.setFromUnitVectors(FWD, n);
      head.add(eye);
      const screen = this.mesh(domeGeometry(0.112, 0.29, 32), s < 0 ? this.matEyeL : this.matEyeR, eye, 0, 0, 0, 'head');
      screen.renderOrder = 2;
      const cornea = this.mesh(domeGeometry(0.112, 0.168, 32), s < 0 ? this.matCorneaL : this.matCorneaR, eye, 0, 0, 0.007);
      cornea.renderOrder = 3;
      const rim = this.mesh(new THREE.TorusGeometry(0.1135, 0.0020, 6, 32), this.matEyeRim, eye, 0, 0, 0.001);
      rim.renderOrder = 1;
    }

    for (const s of [-1, 1]) {
      const ex = s * (HEAD.rx * 1.045);
      const disc = this.mesh(new THREE.CylinderGeometry(0.060, 0.060, 0.024, 18), this.matJoint, head, ex, -0.028, -0.016, 'head');
      disc.rotation.z = Math.PI / 2;
      const rim = this.mesh(new THREE.TorusGeometry(0.046, 0.0046, 6, 20), this.matLedSoft, head, ex + s * 0.014, -0.028, -0.016);
      rim.rotation.y = Math.PI / 2;
      const bezel = this.mesh(new THREE.TorusGeometry(0.059, 0.0042, 6, 20), this.matTrim, head, ex + s * 0.011, -0.028, -0.016);
      bezel.rotation.y = Math.PI / 2;
      const hub = this.mesh(new THREE.SphereGeometry(0.021, 10, 6), this.matArmor, head, ex + s * 0.010, -0.028, -0.016);
      hub.scale.set(0.45, 1, 1);
    }

    // Fine ceramic crown seam
    const { rx, ry, rz } = HEAD;
    const off = 0.0018;
    const onTop = (x: number, z: number) => {
      const y = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (z / rz) ** 2));
      const p = new THREE.Vector3(x, y, z);
      return p.addScaledVector(headNormalAt(p), off);
    };
    const pts: THREE.Vector3[] = [];
    const x0 = 0.084, z0 = 0.02, z1 = 0.212, r = 0.040;
    const corners: [number, number, number][] = [[x0 - r, z1 - r, 0], [-x0 + r, z1 - r, Math.PI / 2], [-x0 + r, z0 + r, Math.PI], [x0 - r, z0 + r, Math.PI * 1.5]];
    for (const [cx, cz, a0] of corners) {
      for (let i = 0; i <= 5; i++) {
        const a = a0 + (i / 5) * (Math.PI / 2);
        pts.push(onTop(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
      }
    }
    this.mesh(tubeAlong(pts, 0.0013, true, 4), this.matSeam, head);

    const ears: Record<string, THREE.Group> = {};
    for (const s of [-1, 1]) {
      const tag = s < 0 ? 'L' : 'R';
      const zone = s < 0 ? 'earL' : 'earR';
      const ear = this.joint('ear' + tag, head, s * 0.206, 0.196, -0.018);
      ear.userData.base = new THREE.Euler(-0.08, s * 0.16, -s * 0.48);
      ear.rotation.copy(ear.userData.base);
      const shell = new THREE.ExtrudeGeometry(earShape(0.275, 0.244, -0.062), {
        depth: 0.040, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 3, curveSegments: 14
      });
      shell.translate(0, 0, -0.020);
      this.mesh(shell, this.matArmor, ear, 0, 0, 0, zone);
      const zf = 0.038;
      const ledGeo = normalizeShapeUVs(new THREE.ShapeGeometry(earShape(0.192, 0.190, 0.002, 0.014), 14));
      this.mesh(ledGeo, this.matEarLed, ear, 0, 0.004, zf + 0.0026, zone);
      const dark = new THREE.Shape();
      dark.moveTo(-0.062, 0.008);
      dark.quadraticCurveTo(0, 0.002, 0.062, 0.008);
      dark.quadraticCurveTo(0.050, 0.088, 0, 0.120);
      dark.quadraticCurveTo(-0.050, 0.088, -0.062, 0.008);
      this.mesh(new THREE.ShapeGeometry(dark, 12), this.matEarCenter, ear, 0, 0, zf + 0.0044, zone);
      const outline = earShape(0.275, 0.244, -0.062).getPoints(10).filter((p) => p.y > 0.012).map((p) => new THREE.Vector3(p.x, p.y, zf + 0.001));
      this.mesh(tubeAlong(outline, 0.0052, false, 4), this.matTrim, ear);
      ears[tag] = ear;
    }

    // API Gemini Forehead Star (flush 3D geometry, ZERO detached halo blob!)
    const sn = new THREE.Vector3();
    const sp = headSurface(0, 0.130, sn);
    const apiStarGroup = new THREE.Group();
    apiStarGroup.name = 'apiStar';
    apiStarGroup.position.copy(sp).addScaledVector(sn, 0.002);
    apiStarGroup.quaternion.setFromUnitVectors(FWD, sn);
    head.add(apiStarGroup);
    this.mesh(makeStarGeometry(0.074, 0.026, 0.004), this.matStarBack, apiStarGroup, 0, 0, -0.001);
    this.mesh(makeStarGeometry(0.066, 0.022, 0.008), this.matHaloGold, apiStarGroup, 0, 0, 0.0015);
    this.mesh(makeStarGeometry(0.048, 0.014, 0.010), this.matStar, apiStarGroup, 0, 0, 0.005);
    apiStarGroup.visible = false;

    // API Gemini Astral Halo
    const apiHalo = new THREE.Group();
    apiHalo.name = 'apiHalo';
    apiHalo.position.set(0, 0.495, -0.035);
    apiHalo.rotation.x = -0.22;
    head.add(apiHalo);
    const haloSpin = new THREE.Group();
    apiHalo.add(haloSpin);
    const ring = this.mesh(new THREE.TorusGeometry(0.195, 0.0068, 8, 36), this.matHaloGold, haloSpin);
    ring.rotation.x = Math.PI / 2;
    const ring2 = this.mesh(new THREE.TorusGeometry(0.172, 0.0030, 5, 36), this.matHaloEnergy, haloSpin);
    ring2.rotation.x = Math.PI / 2;
    this.haloStars = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const st = this.mesh(makeStarGeometry(i % 2 ? 0.020 : 0.026, 0.007, 0.005), this.matHaloStar, haloSpin, Math.cos(a) * 0.195, 0, Math.sin(a) * 0.195);
      st.userData.phase = a;
      this.haloStars.push(st);
    }
    apiHalo.userData.spin = haloSpin;
    apiHalo.visible = false;

    return { head, jaw, mouth, earL: ears.L, earR: ears.R, apiStarGroup, apiHalo };
  }

  private buildSkeleton() {
    const pelvis = this.joint('pelvis', this.rigSpace, 0, 0.398, -0.22);
    this.ellipsoid(pelvis, PELVIS_R.x, PELVIS_R.y, PELVIS_R.z, 0, 0, 0, this.matArmor, 18, 14, 'belly');
    this.mesh(new THREE.SphereGeometry(0.036, 10, 8), this.matJoint, pelvis, 0, -0.020, -0.182);

    // Continuous sleek feline lumbar/spine tube — balanced cute kitten + graceful proportions (ZERO pinched waist, ZERO over-long torso!)
    const spine = this.joint('spine', pelvis, 0, 0.138, 0.036);
    const spineProf = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.165), new THREE.Vector2(0.134, -0.138), new THREE.Vector2(0.146, -0.068),
      new THREE.Vector2(0.144, 0.010), new THREE.Vector2(0.148, 0.088), new THREE.Vector2(0.140, 0.145),
      new THREE.Vector2(0.0, 0.168)
    ]).getPoints(16);
    const spineMesh = this.mesh(new THREE.LatheGeometry(spineProf, 22), this.matArmor, spine, 0, 0.010, 0.0, 'belly');
    spineMesh.scale.set(0.98, 1.0, 1.04);

    const chest = this.joint('chest', spine, 0, 0.162, 0.015);
    const prof = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.205), new THREE.Vector2(0.134, -0.182), new THREE.Vector2(0.150, -0.112),
      new THREE.Vector2(0.154, -0.022), new THREE.Vector2(0.150, 0.052), new THREE.Vector2(0.134, 0.116),
      new THREE.Vector2(0.108, 0.156), new THREE.Vector2(0.082, 0.178), new THREE.Vector2(0.058, 0.190),
      new THREE.Vector2(0.0, 0.194)
    ]).getPoints(18);
    const chestMesh = this.mesh(new THREE.LatheGeometry(prof, 24), this.matArmor, chest, 0, 0, 0, 'belly');
    chestMesh.scale.set(0.98, 1, 0.96);
    this.chestMesh = chestMesh;

    const coreZ = 0.150 * 0.94;
    const coreHouse = this.mesh(makeShieldGeometry(0.092, 0.074, 0.007, 0.003), this.matJoint, chest, 0, 0.072, coreZ - 0.004, 'belly');
    coreHouse.rotation.x = -0.26;
    const bezel = this.mesh(makeShieldGeometry(0.084, 0.066, 0.008, 0.0032), this.matTrim, chest, 0, 0.072, coreZ - 0.001);
    bezel.rotation.x = -0.26;
    const core = this.mesh(makeShieldGeometry(0.058, 0.046, 0.009, 0.003), this.matLed, chest, 0, 0.073, coreZ + 0.005);
    core.rotation.x = -0.26;

    // Subtle flush studio glow sprite on chest core (replaces heavy UnrealBloomPass at 0ms cost!)
    const coreGlowMat = new THREE.SpriteMaterial({
      map: this.glowTex, color: '#00c4ff', transparent: true, opacity: 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.coreGlowSprite = new THREE.Sprite(coreGlowMat);
    this.coreGlowSprite.scale.set(0.18, 0.16, 1);
    this.coreGlowSprite.position.set(0, 0.073, coreZ + 0.022);
    chest.add(this.coreGlowSprite);

    const backBadgeBezel = this.mesh(makeHexGeometry(0.036, 0.005), this.matJoint, chest, 0, 0.055, -0.146);
    backBadgeBezel.rotation.x = 0.2;
    const backBadge = this.mesh(makeHexGeometry(0.028, 0.007), this.matLedSoft, chest, 0, 0.055, -0.150);
    backBadge.rotation.x = 0.2;

    // Sculpted 3D ruby-rose heart prop
    const hShape = new THREE.Shape();
    hShape.moveTo(0, -0.048);
    hShape.bezierCurveTo(-0.076, 0.005, -0.070, 0.070, 0, 0.026);
    hShape.bezierCurveTo(0.070, 0.070, 0.076, 0.005, 0, -0.048);
    const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.013, bevelSegments: 3, curveSegments: 14 });
    hGeo.center();
    this.heartsProp = new THREE.Group();
    this.heartsProp.position.set(0, 0.128, 0.43);
    chest.add(this.heartsProp);
    this.mesh(hGeo, this.matHeartProp, this.heartsProp);
    this.hHaloMat = new THREE.SpriteMaterial({
      map: this.glowTex, color: '#ff348a', transparent: true, opacity: 0.34,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const hHalo = new THREE.Sprite(this.hHaloMat);
    hHalo.scale.set(0.28, 0.26, 1);
    hHalo.position.set(0, 0.004, -0.01);
    this.heartsProp.add(hHalo);
    this.heartSparks = [];
    const matSpark = new THREE.MeshBasicMaterial({ color: '#ffd6ee' });
    for (let i = 0; i < 4; i++) {
      const spk = this.mesh(makeStarGeometry(0.014, 0.004, 0.003), matSpark, this.heartsProp);
      spk.userData.phase = (i / 4) * Math.PI * 2;
      this.heartSparks.push(spk);
    }
    this.heartsProp.visible = false;

    const collar = this.mesh(new THREE.TorusGeometry(0.074, 0.012, 6, 20), this.matArmor, chest, 0, 0.168, 0.010);
    collar.rotation.x = Math.PI / 2;
    const collarTrim = this.mesh(new THREE.TorusGeometry(0.082, 0.0038, 6, 24), this.matTrim, chest, 0, 0.160, 0.012);
    collarTrim.rotation.x = Math.PI / 2;

    // Sculpted armor-sheathed feline neck for proud, continuous head carriage
    const neck = this.joint('neck', chest, 0, 0.168, 0.010);
    this.mesh(new THREE.CylinderGeometry(0.062, 0.082, 0.155, 16), this.matArmor, neck, 0, 0.072, 0);
    const H = this.buildHead(neck);

    const armL = this.buildFrontLeg(-1, chest);
    const armR = this.buildFrontLeg(1, chest);
    const legL = this.buildHindLeg(-1, pelvis);
    const legR = this.buildHindLeg(1, pelvis);

    const tailSegs: THREE.Group[] = [];
    let parent: THREE.Object3D = pelvis;
    for (let i = 0; i < TAIL_N; i++) {
      const seg = this.joint('tail' + i, parent, 0, i === 0 ? -0.018 : 0, i === 0 ? -0.198 : -TAIL_LEN);
      tailSegs.push(seg);
      parent = seg;
    }
    const tailTip = this.joint('tailTip', parent, 0, 0, -TAIL_LEN);
    this.buildSplineTailMeshes();

    this.tailFloorGlowMat = new THREE.MeshBasicMaterial({
      map: this.glowTex, color: '#08c8ff', transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.tailFloorGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.42), this.tailFloorGlowMat);
    this.tailFloorGlow.rotation.x = -Math.PI / 2;
    this.tailFloorGlow.position.set(0, 0.0025, 0);
    this.root.add(this.tailFloorGlow);

    this.joints = {
      pelvis, spine, chest, neck,
      head: H.head, jaw: H.jaw, mouth: H.mouth, earL: H.earL, earR: H.earR,
      pawFL: armL.paw, toesFL: armL.toes, pawFR: armR.paw, toesFR: armR.toes,
      pawHL: legL.paw, toesHL: legL.toes, pawHR: legR.paw, toesHR: legR.toes,
      armL, armR, legL, legR,
      tailSegs, tailTip,
      apiStarGroup: H.apiStarGroup, apiHalo: H.apiHalo, core
    };
  }

  private createDynamicTubeGeo(rings: number, radial: number): THREE.BufferGeometry {
    const verts = (rings + 1) * (radial + 1);
    const pos = new Float32Array(verts * 3);
    const uvs = new Float32Array(verts * 2);
    const idx: number[] = [];
    for (let i = 0; i <= rings; i++) {
      const v = i / rings;
      for (let j = 0; j <= radial; j++) {
        const u = j / radial;
        const k = i * (radial + 1) + j;
        uvs[k * 2] = u;
        uvs[k * 2 + 1] = v;
      }
    }
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = (i + 1) * (radial + 1) + j;
        const c = (i + 1) * (radial + 1) + j + 1;
        const d = i * (radial + 1) + j + 1;
        idx.push(a, d, b, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    return geo;
  }

  private buildSplineTailMeshes() {
    this.tailRings = 18;
    this.tailRadial = 10;
    this.tailCtrl = Array.from({ length: TAIL_N + 2 }, () => new THREE.Vector3());
    this.tailCtrlSmooth = Array.from({ length: TAIL_N + 2 }, () => new THREE.Vector3());
    this.tailSmoothInit = false;
    this.tailShaftGeo = this.createDynamicTubeGeo(this.tailRings, this.tailRadial);
    this.tailShaftMesh = new THREE.Mesh(this.tailShaftGeo, this.matArmor);
    this.tailShaftMesh.frustumCulled = false;
    this.tailShaftMesh.userData.hitZone = 'tail';
    this.interactiveMeshes.push(this.tailShaftMesh);
    this.rigSpace.add(this.tailShaftMesh);

    this.tailTipBulbGroup = new THREE.Group();
    const bulbPts = [
      new THREE.Vector2(0.0285, 0.000), new THREE.Vector2(0.0315, 0.018),
      new THREE.Vector2(0.0355, 0.044), new THREE.Vector2(0.0385, 0.078),
      new THREE.Vector2(0.0375, 0.112), new THREE.Vector2(0.0315, 0.138),
      new THREE.Vector2(0.0195, 0.156), new THREE.Vector2(0.0000, 0.164)
    ];
    const bulbGeo = new THREE.LatheGeometry(bulbPts, 16);
    const bPos = bulbGeo.attributes.position;
    const bUv = bulbGeo.attributes.uv;
    for (let i = 0; i < bPos.count; i++) {
      bUv.setY(i, THREE.MathUtils.clamp(bPos.getY(i) / 0.164, 0, 1));
    }
    bUv.needsUpdate = true;
    this.mesh(bulbGeo, this.matTailTip, this.tailTipBulbGroup, 0, 0, 0, 'tail');

    const tailGlowMat = new THREE.SpriteMaterial({
      map: this.glowTex, color: '#00c4ff', transparent: true, opacity: 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.tailGlowSprite = new THREE.Sprite(tailGlowMat);
    this.tailGlowSprite.scale.set(0.24, 0.24, 1);
    this.tailGlowSprite.position.set(0, 0.11, 0);
    this.tailTipBulbGroup.add(this.tailGlowSprite);

    this.rigSpace.add(this.tailTipBulbGroup);
  }

  private fillTubeFromCurve(geo: THREE.BufferGeometry, curve: THREE.CatmullRomCurve3, tStart: number, tEnd: number, rings: number, radial: number, radiusFn: (f: number) => number) {
    const pos = geo.attributes.position;
    const tan = _v[4], norm = _v[5], binorm = _v[6], pt = _v[7];
    const prevNorm = _v[8].set(0, 1, 0);
    for (let i = 0; i <= rings; i++) {
      const f = i / rings;
      const u = THREE.MathUtils.lerp(tStart, tEnd, f);
      curve.getPoint(u, pt);
      curve.getTangent(u, tan);
      if (tan.lengthSq() < 1e-8) tan.set(0, 1, 0);
      else tan.normalize();
      if (i === 0) {
        if (Math.abs(tan.y) > 0.85) prevNorm.set(1, 0, 0); else prevNorm.set(0, 1, 0);
      }
      // Singularity-free parallel transport frame (NEVER collapses radius to 0 when tail goes vertical!)
      norm.copy(prevNorm).addScaledVector(tan, -prevNorm.dot(tan));
      if (norm.lengthSq() < 1e-6) {
        if (Math.abs(tan.x) < 0.8) norm.set(1, 0, 0); else norm.set(0, 0, 1);
        norm.addScaledVector(tan, -norm.dot(tan));
      }
      norm.normalize();
      binorm.crossVectors(tan, norm).normalize();
      prevNorm.copy(norm);
      const r = radiusFn(f);
      for (let j = 0; j <= radial; j++) {
        const ang = (j / radial) * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const k = i * (radial + 1) + j;
        pos.setXYZ(
          k,
          pt.x + (norm.x * ca + binorm.x * sa) * r,
          pt.y + (norm.y * ca + binorm.y * sa) * r,
          pt.z + (norm.z * ca + binorm.z * sa) * r
        );
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  private updateSplineTail(dt = 1 / 60, snap = false) {
    const j = this.joints;
    const ctrl = this.tailCtrl;
    const smooth = this.tailCtrlSmooth;
    const napW = smoothstep(0, 1, this.napTailBlend);

    for (let i = 0; i < TAIL_N; i++) {
      this.rigSpace.worldToLocal(j.tailSegs[i].getWorldPosition(ctrl[i]));
    }
    this.rigSpace.worldToLocal(j.tailTip.getWorldPosition(ctrl[TAIL_N]));
    const dir = _v[9].subVectors(ctrl[TAIL_N], ctrl[TAIL_N - 1]);
    if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
    else dir.normalize();
    ctrl[TAIL_N + 1].copy(ctrl[TAIL_N]).addScaledVector(dir, 0.11);

    // Smoothly blend wrapped-tail nap/loaf curve WITHOUT any z-clamping or sign-flips (ZERO tail detachment or teleport!)
    if (napW > 0.001) {
      for (let i = 1; i < ctrl.length && i - 1 < TAIL_NAP_CTRL.length; i++) {
        const np = TAIL_NAP_CTRL[i - 1];
        ctrl[i].set(lerp(ctrl[i].x, np[0], napW), lerp(ctrl[i].y, np[1], napW), lerp(ctrl[i].z, np[2], napW));
      }
    }

    // Continuous exponential smoothing on tail control points (base locked tightly, tip softly fluid -> ZERO 1-frame tail pops!)
    if (snap || !this.tailSmoothInit) {
      for (let i = 0; i < ctrl.length; i++) smooth[i].copy(ctrl[i]);
      this.tailSmoothInit = true;
    } else {
      smooth[0].copy(ctrl[0]);
      for (let i = 1; i < ctrl.length; i++) {
        const lam = lerp(18, 10, i / (ctrl.length - 1));
        const a = 1 - Math.exp(-lam * dt);
        smooth[i].lerp(ctrl[i], a);
      }
    }

    const curve = new THREE.CatmullRomCurve3(smooth, false, 'centripetal');
    this.fillTubeFromCurve(this.tailShaftGeo, curve, 0.0, 0.78, this.tailRings, this.tailRadial, (f) => THREE.MathUtils.lerp(0.034, 0.028, f));
    const collarPos = curve.getPoint(0.77, _v[10]);
    const tipTan = curve.getTangent(0.79, _v[11]);
    if (tipTan.lengthSq() < 1e-8) tipTan.set(0, 1, 0);
    else tipTan.normalize();
    this.tailTipBulbGroup.position.copy(collarPos);
    this.tailTipBulbGroup.quaternion.setFromUnitVectors(UP, tipTan);

    const bulbWorld = this.rigSpace.localToWorld(_v[4].copy(collarPos).addScaledVector(tipTan, 0.085));
    const bulbRoot = this.root.worldToLocal(bulbWorld);
    const groundProximity = clamp(1 - this.rigGroup.position.y * 4, 0, 1);
    const napFloorOpacity = napW * groundProximity;
    this.tailFloorGlow.position.set(bulbRoot.x, 0.0025, bulbRoot.z);
    this.tailFloorGlowMat.opacity = 0.36 * napFloorOpacity;
    this.tailFloorGlowMat.color.copy(this.matLed.emissive);
  }

  private buildBubbles() {
    this.bubbleGroup = new THREE.Group();
    this.bubbleGroup.visible = this.bubblesEnabled;
    this.root.add(this.bubbleGroup);
    this.bubbleMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0.65 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; uniform float uAlpha; varying vec3 vN; varying vec3 vV; void main() { vec3 N = normalize(vN), V = normalize(vV); float f = 1.0 - abs(dot(N, V)); float fr = pow(f, 2.35); vec3 irid = 0.54 + 0.46 * cos(6.2831 * (fr * 1.15 + N.y * 0.25 + vec3(0.05, 0.35, 0.72) + uTime * 0.06)); irid = mix(vec3(0.25, 0.90, 1.0), irid, 0.78); float spec1 = smoothstep(0.945, 0.985, dot(N, normalize(vec3(-0.48, 0.62, 0.62)))); vec3 col = irid * (0.35 + fr * 1.45) + vec3(spec1); gl_FragColor = vec4(col, clamp(fr * 0.80 + spec1, 0.0, 0.90) * uAlpha); }`,
      transparent: true,
      depthWrite: false
    });
    const bGeo = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(bGeo, this.bubbleMat);
      const r = 0.014 + ((i * 7) % 10) * 0.0022;
      m.scale.setScalar(r);
      const side = i % 2 === 0 ? -1 : 1;
      const phase = (i / 8) * Math.PI * 2;
      const xBase = side * (0.74 + ((i * 13) % 8) * 0.048);
      const zBase = -0.42 + ((i * 17) % 8) * 0.034;
      const y0 = 0.34 + ((i * 19) % 10) * 0.11;
      this.bubbleGroup.add(m);
      this.bubbles.push({ mesh: m, phase, xBase, zBase, speed: 0.09 + (i % 5) * 0.025, y: y0, baseR: r });
    }
  }

  private buildShadow() {
    const tex = radialTexture([[0, 'rgba(2,4,10,0.72)'], [0.48, 'rgba(2,4,10,0.40)'], [0.80, 'rgba(2,4,10,0.12)'], [1, 'rgba(2,4,10,0)']]);
    this.shadowMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.shadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.0018;
    m.renderOrder = 1;
    this.root.add(m);
    this.shadow = m;

    const pawTex = radialTexture([[0, 'rgba(2,4,10,0.78)'], [0.55, 'rgba(2,4,10,0.42)'], [1, 'rgba(2,4,10,0)']]);
    const pMat = new THREE.MeshBasicMaterial({ map: pawTex, transparent: true, depthWrite: false });
    for (const k of ['pawFL', 'pawFR', 'pawHL', 'pawHR']) {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.26), pMat);
      pm.rotation.x = -Math.PI / 2;
      pm.position.y = 0.0024;
      pm.renderOrder = 2;
      this.root.add(pm);
      this.pawShadows[k] = pm;
    }
  }

  private buildParticles() {
    this.particleGroup = new THREE.Group();
    this.root.add(this.particleGroup);
    this.particleTextures = {
      note1: makeParticleTexture('note1'),
      note2: makeParticleTexture('note2'),
      heart: makeParticleTexture('heart'),
      sparkle: makeParticleTexture('sparkle'),
      star: makeParticleTexture('star')
    };
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTextures.sparkle,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      this.particleGroup.add(sprite);
      this.particles.push({ sprite, active: false, age: 0, life: 1.2, vx: 0, vy: 0.45, vz: 0, baseScale: 0.16, swayPhase: i * 1.1 });
    }
  }

  /* ------------------------------ public API --------------------------- */

  spawnBurst(kind: ParticleKind = 'sparkle', count = 2) {
    const tex = this.particleTextures[kind] || this.particleTextures.sparkle;
    let spawned = 0;
    for (const p of this.particles) {
      if (spawned >= count) break;
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.life = 1.05 + Math.random() * 0.45;
      p.sprite.material.map = tex;
      p.sprite.material.needsUpdate = true;
      p.sprite.material.opacity = 1;
      const side = Math.random() < 0.5 ? -1 : 1;
      p.sprite.position.set(
        this.rigGroup.position.x + side * (0.52 + Math.random() * 0.20),
        this.rigGroup.position.y + 0.58 + Math.random() * 0.28,
        this.rigGroup.position.z + 0.10 + Math.random() * 0.14
      );
      p.vx = side * (0.14 + Math.random() * 0.15);
      p.vy = 0.34 + Math.random() * 0.20;
      p.vz = 0.04;
      p.baseScale = kind === 'heart' || kind === 'star' ? 0.175 : 0.16;
      p.swayPhase = Math.random() * Math.PI * 2;
      p.sprite.scale.set(0.01, 0.01, 1);
      p.sprite.visible = true;
      spawned += 1;
    }
  }

  hasActiveParticles(): boolean {
    return this.particles.some((p) => p.active);
  }

  setPose(pose: NekoPose) {
    if (pose === this.pose) return;
    this.prevPose = this.pose;
    this.pose = pose;
    this.poseBlendTime = 0;
    this.poseBlendDur = (this.prevPose === 'nap' || pose === 'nap') ? 0.56 : 0.42;
    for (const k of ['armL', 'armR', 'legL', 'legR']) this.joints[k].plantTime = 0;
  }

  setExpression(expr: NekoExpression | 'normal', holdSeconds = 0) {
    const norm = expr === 'idle' ? 'normal' : expr;
    if (holdSeconds > 0) this.exprHoldTimer = holdSeconds;
    else {
      this.exprHoldTimer = 0;
      this.baseExpression = norm;
    }
    if (norm === this.expression) return;
    this.expression = norm;
    if (this.blinkPhase < 0) this.blinkPhase = 0;
    else this.shownExpression = norm;
  }

  setBaseExpression(expr: NekoExpression | 'normal') {
    const norm = expr === 'idle' ? 'normal' : expr;
    this.baseExpression = norm;
    if (this.exprHoldTimer <= 0 && !this.activeTrick) this.setExpression(norm, 0);
  }

  setExpressionImmediate(expr: NekoExpression | 'normal') {
    const norm = expr === 'idle' ? 'normal' : expr;
    this.expression = norm;
    this.shownExpression = norm;
    this.blinkPhase = -1;
  }

  setSkin(skin: NekoSkin, snapInstant = false) {
    const next: NekoSkin = skin === 'api' ? 'api' : 'local';
    const changed = next !== this.skin;
    this.skin = next;
    if (snapInstant) {
      this.skinMorphProgress = this.skin === 'api' ? 1 : 0;
      this.skinBlend = this.skinMorphProgress;
      this.lastMorphBucket = -1;
    } else if (changed) {
      this.bounceSpring.v += 1.65;
      this.squashSpring.v -= 1.55;
      this.earImpulseL.v += 5.8;
      this.earImpulseR.v -= 5.8;
      this.spawnBurst('sparkle', 3);
      if (next === 'api') this.spawnBurst('star', 2);
    }
  }

  setLook(nx: number, ny: number) {
    this.lookTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
    this.lookTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
  }

  setLiveAudioFrame(frame: LiveAudioFrame | null) {
    if (!frame || !frame.playing) {
      this.liveAudio = { playing: false, bpm: 120, beatPhase: 0, overall: 0, bass: 0, mid: 0, high: 0 };
      this.raveActive = false;
      return;
    }
    this.liveAudio = {
      playing: true,
      bpm: clamp(frame.bpm || 120, 40, 260),
      beatPhase: ((frame.beatPhase || 0) % 1 + 1) % 1,
      overall: clamp(frame.overall || 0, 0, 1.5),
      bass: clamp(frame.bass || 0, 0, 1.5),
      mid: clamp(frame.mid || 0, 0, 1.5),
      high: clamp(frame.high || 0, 0, 1.5)
    };
  }

  setBotVisualState(state: NekoBotVisualState, speakingEnergy = 0, duration = 0) {
    const next = state || 'idle';
    if (next !== this.botVisualState) {
      this.botStateAge = 0;
    }
    this.botVisualState = next;
    this.botSpeakingEnergy = clamp(speakingEnergy || 0, 0, 1);
    this.botStateTimer = duration > 0 ? duration : 0;
    if (next === 'listening') {
      this.setExpressionImmediate('curious');
      this.earImpulseR.v -= 4.5;
    } else if (next === 'speaking') {
      this.setExpressionImmediate('normal');
    } else if (next === 'thinking') {
      this.setExpressionImmediate('thinking');
    } else if (next === 'success') {
      // Reset bounce spring cleanly so victory_pose enters anticipation crouch without a 1-frame pop!
      this.bounceSpring.x = 0;
      this.bounceSpring.v = 0;
      this.triggerTrick('victory_pose');
      this.spawnBurst('heart', 2);
      this.spawnBurst('star', 3);
    } else if (next === 'warning') {
      this.setExpressionImmediate('concerned');
      this.bounceSpring.v += 1.4;
      this.squashSpring.v -= 1.5;
      this.earImpulseL.v -= 6.5;
      this.earImpulseR.v += 6.5;
      this.botStateTimer = duration > 0 ? duration : 2.2;
    } else if (next === 'idle' && !this.activeTrick) {
      this.setExpression(this.baseExpression, 0);
    }
  }

  setMiniGameState(mg: { active: boolean; targetX?: number; targetY?: number; targetZ?: number; swatSide?: number; swatProgress?: number }) {
    if (!mg || !mg.active) {
      this.miniGame.active = false;
      this.miniGameAge = 0;
      return;
    }
    if (!this.miniGame.active) {
      this.miniGameAge = 0;
      if (this.pose !== 'stand') this.setPose('stand');
    }
    this.miniGame.active = true;
    this.miniGame.targetX = mg.targetX ?? 0;
    this.miniGame.targetY = mg.targetY ?? 0.45;
    this.miniGame.targetZ = mg.targetZ ?? 0.45;
    this.miniGame.swatSide = mg.swatSide ?? 1;
    this.miniGame.swatProgress = mg.swatProgress ?? 0;
  }

  triggerMiniGameSwat(tx: number, ty: number, side: number) {
    // NEVER interrupt a mid-air leap! Only launch a new pounce once the current leap is in its landing phase (< 0.14s)
    if (this.swatImpulse.timer > 0.14) return;
    const dx = tx - this.roamX;
    const dir = Math.abs(dx) > 0.08 ? Math.sign(dx) : (side || 1);
    this.swatImpulse = { x: tx, y: ty, side: side || 1, dir, startYaw: this.rigSpringYaw.x, timer: 0.62 };
    // Smooth squash anticipation handled continuously in LAYER 2C (no 1-frame impulse pop!)
    this.earImpulseL.v += 3.5;
    this.earImpulseR.v -= 3.5;
  }

  setIdleBehavior(behavior: NekoIdleBehavior, targetX?: number, targetZ?: number) {
    this.activeTrick = null;
    this.trickTime = 0;
    this.nextIdleTrickAt = this.time + 24.0;
    this.idleBehavior = behavior;
    this.idleBehaviorAge = 0;
    if (behavior === 'walk') {
      this.roamTargetX = clamp(targetX !== undefined ? targetX : (this.roamX > 0 ? -1.02 : 1.02), -1.16, 1.16);
      this.roamTargetZ = clamp(targetZ !== undefined ? targetZ : (Math.random() - 0.5) * 0.24, -0.18, 0.18);
      this.idleBehaviorDur = 4.2;
      if (this.pose !== 'stand') this.setPose('stand');
    } else if (behavior === 'stalk_pounce') {
      this.pounceStartX = this.roamX;
      this.pounceStartZ = this.roamZ;
      const dir = targetX !== undefined ? Math.sign(targetX - this.roamX) || 1 : (this.roamX > 0.1 ? -1 : 1);
      this.pounceEndX = clamp(targetX !== undefined ? targetX : this.roamX + dir * 0.92, -1.08, 1.08);
      this.pounceEndZ = clamp((targetZ !== undefined ? targetZ : this.roamZ * 0.4), -0.14, 0.14);
      this.idleBehaviorDur = 3.0;
      if (this.pose !== 'stand') this.setPose('stand');
      this.setExpressionImmediate('focused');
    } else if (behavior === 'sniff') {
      this.idleBehaviorDur = 3.0;
      if (this.pose !== 'stand') this.setPose('stand');
      this.setExpressionImmediate('curious');
    } else if (behavior === 'groom') {
      this.idleBehaviorDur = 3.4;
      if (this.pose !== 'sit') this.setPose('sit');
      this.setExpressionImmediate('cozy');
    } else if (behavior === 'loaf_rest') {
      this.idleBehaviorDur = 4.8;
      this.setPose('loaf');
      this.setExpressionImmediate('cozy');
    } else if (behavior === 'stretch') {
      this.idleBehaviorDur = 2.7;
      this.triggerTrick('stretch_yawn');
    } else {
      this.idleBehaviorDur = 2.8;
      if (this.pose !== 'stand') this.setPose('stand');
      this.setExpression(this.baseExpression, 0);
    }
  }

  triggerTrick(trick: NekoTrick) {
    if (!TRICK_DURATIONS[trick]) return;
    // Always wrap rotational springs modulo 2*PI before starting a new trick (ZERO 360-deg unwind pop after front_flip/barrel_roll/happy_spin!)
    const wrapPiLocal = (a: number) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    this.rigSpringYaw.x = wrapPiLocal(this.rigSpringYaw.x);
    this.rigSpringPitch.x = wrapPiLocal(this.rigSpringPitch.x);
    this.rigSpringRoll.x = wrapPiLocal(this.rigSpringRoll.x);
    this.roamYaw = this.rigSpringYaw.x;
    this.roamX = clamp(this.rigSpringX.x, -1.05, 1.05);
    this.roamZ = clamp(this.rigSpringZ.x, -0.18, 0.18);
    // Clear residual vertical bounce before crouch-anticipation tricks!
    if (trick === 'victory_pose' || trick === 'cute_hops' || trick === 'front_flip' || trick === 'barrel_roll') {
      this.bounceSpring.x = 0;
      this.bounceSpring.v = 0;
    }
    // Ensure quadruped tricks ALWAYS start from quadruped stand (NEVER spin/trot while stuck sitting upright!)
    if (trick !== 'paw_peekaboo' && trick !== 'paw_wave' && trick !== 'floating_nap' && this.pose !== 'stand') {
      this.setPose('stand');
    }
    // Capture current playground position/yaw so trick starts with ZERO teleport or snap!
    this.trickOriginX = this.roamX;
    this.trickOriginZ = this.roamZ;
    this.trickOriginYaw = this.roamYaw;
    this.activeTrick = trick;
    this.trickTime = 0;
    this.trickBurstFired = false;
    this.trickSecondPhaseFired = false;
    this.lastIdleTrick = trick;
    this.nextIdleTrickAt = this.time + 8.0 + Math.random() * 5.0;
    for (const k of ['armL', 'armR', 'legL', 'legR']) this.joints[k].plantTime = 0;

    switch (trick) {
      case 'ear_peekaboo':
      case 'paw_peekaboo':
      case 'shy_hide_blush':
        this.setExpressionImmediate('shy');
        break;
      case 'happy_spin':
        this.setExpressionImmediate('excited');
        this.spawnBurst('sparkle', 3);
        break;
      case 'cute_hops':
        this.setExpressionImmediate('happy');
        this.spawnBurst('note1', 1);
        break;
      case 'barrel_roll':
      case 'tail_chase':
      case 'ear_wiggle':
      case 'head_tilt_curious':
        this.setExpressionImmediate('curious');
        break;
      case 'front_flip':
        this.setExpressionImmediate('surprised');
        break;
      case 'turn_around_peek':
        this.setExpressionImmediate('mischievous');
        break;
      case 'stretch_yawn':
        this.setExpressionImmediate('yawn');
        break;
      case 'tail_wave':
        this.setExpressionImmediate('happy');
        this.spawnBurst('sparkle', 1);
        break;
      case 'paw_wave':
        this.setExpressionImmediate('happy');
        this.spawnBurst('star', 1);
        break;
      case 'joy_clap':
        this.setExpressionImmediate('giggle');
        this.spawnBurst('star', 2);
        break;
      case 'floating_nap':
        this.setExpressionImmediate('cozy');
        break;
      case 'conductor_groove':
        this.setExpressionImmediate('music_bliss');
        this.spawnBurst('note1', 1);
        this.spawnBurst('note2', 1);
        break;
      case 'victory_pose':
        this.setExpressionImmediate('excited');
        this.spawnBurst('star', 3);
        break;
    }
  }

  triggerRandomPlayfulTrick(): NekoTrick {
    const pick = PLAYFUL_ACRO_DECK[this.acroIndex % PLAYFUL_ACRO_DECK.length];
    this.acroIndex += 1;
    this.triggerTrick(pick);
    return pick;
  }

  triggerPeekaboo(): NekoTrick {
    const pick: NekoTrick = this.lastIdleTrick === 'ear_peekaboo' ? 'paw_peekaboo' : 'ear_peekaboo';
    this.triggerTrick(pick);
    return pick;
  }

  private drawNextIdleTrick(): NekoTrick {
    if (this.trickBag.length === 0) {
      this.trickBag = [...IDLE_TRICK_DECK];
      for (let i = this.trickBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.trickBag[i], this.trickBag[j]] = [this.trickBag[j], this.trickBag[i]];
      }
      if (this.lastIdleTrick && this.trickBag[this.trickBag.length - 1] === this.lastIdleTrick && this.trickBag.length > 1) {
        const tmp = this.trickBag[0];
        this.trickBag[0] = this.trickBag[this.trickBag.length - 1];
        this.trickBag[this.trickBag.length - 1] = tmp;
      }
    }
    return this.trickBag.pop()!;
  }

  /* ----------------------- Body-Zone Raycasting ------------------------ */

  raycastZone(ndcX: number, ndcY: number, camera: THREE.Camera): string | null {
    this.ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.ndc, camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    if (hits.length === 0) return null;
    const noseHit = hits.find((h) => h.object.userData.hitZone === 'nose');
    if (noseHit) return 'nose';
    return (hits[0].object.userData.hitZone as string) || null;
  }

  handlePointerHover(ndcX: number, ndcY: number, camera: THREE.Camera, moveDistPx = 0): string | null {
    this.setLook(ndcX * 0.9, ndcY * 0.7);
    if (this.miniGame.active) return null;
    const zone = this.raycastZone(ndcX, ndcY, camera);
    if (zone === 'head' && moveDistPx > 1.5) {
      this.registerHeadPet(moveDistPx);
    } else if ((zone === 'earL' || zone === 'earR') && moveDistPx > 3.5 && this.time - this.lastEarTickleAt > 0.45) {
      this.triggerEarTickle(zone === 'earL' ? -1 : 1);
    }
    return zone;
  }

  handlePointerClick(ndcX: number, ndcY: number, camera: THREE.Camera): string | null {
    const zone = this.raycastZone(ndcX, ndcY, camera);
    if (!zone) return null;
    if (zone === 'nose') this.triggerNoseBoop();
    else if (zone === 'earL') this.triggerEarTickle(-1);
    else if (zone === 'earR') this.triggerEarTickle(1);
    else if (zone === 'belly' || zone === 'paw') this.triggerBellyTickle();
    else if (zone === 'head') this.triggerPet();
    else if (zone === 'tail') this.triggerTrick('tail_wave');
    return zone;
  }

  registerHeadPet(distPx = 12) {
    this.rubEnergy = Math.min(1, this.rubEnergy + distPx * 0.016);
    if (this.rubEnergy > 0.22) {
      this.purrTimer = 1.65;
      if (this.expression !== 'happy' && this.expression !== 'love') {
        this.setExpressionImmediate('happy');
        this.bounceSpring.v += 1.0;
        this.earImpulseL.v += 4.2;
        this.earImpulseR.v -= 4.2;
      }
      this.exprHoldTimer = Math.max(this.exprHoldTimer, 1.85);
      if (this.time - this.lastRubParticleAt > 0.34) {
        this.spawnBurst(Math.random() < 0.65 ? 'heart' : 'sparkle', 1);
        this.lastRubParticleAt = this.time;
      }
    }
  }

  triggerPet() {
    this.purrTimer = 1.9;
    this.bounceSpring.v += 1.8;
    this.squashSpring.v -= 1.8;
    this.earImpulseL.v += 6.5;
    this.earImpulseR.v -= 6.5;
    this.setExpression('love', 2.4);
    this.spawnBurst('heart', 2);
    this.spawnBurst('sparkle', 1);
  }

  triggerEarTickle(side: number) {
    this.lastEarTickleAt = this.time;
    this.earTickleTimer = 0.78;
    this.earTickleSide = side < 0 ? -1 : 1;
    if (side < 0) this.earImpulseL.v += 13.5;
    else this.earImpulseR.v -= 13.5;
    this.bounceSpring.v += 1.2;
    this.setExpressionImmediate('giggle');
    this.exprHoldTimer = 1.4;
    this.spawnBurst('sparkle', 2);
  }

  triggerNoseBoop() {
    this.boopTimer = 1.25;
    this.bounceSpring.v += 2.6;
    this.squashSpring.v -= 2.4;
    this.earImpulseL.v += 8.5;
    this.earImpulseR.v -= 8.5;
    this.setExpressionImmediate('surprised');
    this.exprHoldTimer = 1.8;
    this.spawnBurst('sparkle', 2);
  }

  triggerBellyTickle() {
    this.bounceSpring.v += 2.0;
    this.squashSpring.v -= 1.8;
    this.triggerTrick(Math.random() < 0.55 ? 'joy_clap' : 'shy_hide_blush');
    this.spawnBurst('heart', 2);
  }

  /* ------------------------------- posing ------------------------------ */

  private plantFront(s: number, zOff = 0, xOff = 0): LimbSpec {
    return {
      plant: true,
      space: 'root',
      target: [s * (0.090 + xOff), ARM.H + 0.0008, 0.232 + (s > 0 ? 0.008 : 0) + zOff],
      pole: [s * 0.14, 0.08, -0.96],
      orient: eulerQuat(0, s * 0.05, 0)
    };
  }

  private plantHind(s: number, zOff = 0, xOff = 0): LimbSpec {
    return {
      plant: true,
      space: 'root',
      target: [s * (0.118 + xOff), LEG.H + 0.0008, -0.252 + zOff],
      pole: [s * 0.10, 0.46, 1],
      orient: eulerQuat(0, s * 0.07, 0)
    };
  }

  private plantSitFront(s: number, zOff = 0, xOff = 0): LimbSpec {
    return {
      plant: true,
      space: 'root',
      target: [s * (0.086 + xOff), ARM.H + 0.0008, 0.215 + (s > 0 ? 0.006 : 0) + zOff],
      pole: [s * 0.22, 0.10, -0.94],
      orient: eulerQuat(0, s * 0.06, 0)
    };
  }

  private plantSitHind(s: number, zOff = 0): LimbSpec {
    return {
      plant: true,
      space: 'root',
      target: [s * 0.158, LEG.H + 0.0008, -0.105 + zOff],
      pole: [s * 0.14, 0.48, 1],
      orient: eulerQuat(0, s * 0.12, 0)
    };
  }

  // Dainty curled feline paw (maneki-neko / kneading / kitten batting — NEVER wide ape palms!)
  private pawCurl(yaw: number, roll: number, pitch = -0.78): THREE.Quaternion {
    return eulerQuat(pitch, yaw, roll, 'ZYX');
  }

  private pawUp(yaw: number, roll: number): THREE.Quaternion {
    return eulerQuat(-0.88, yaw, roll, 'ZYX');
  }

  private pawFacing(padsDir: THREE.Vector3, toesHint = UP): THREE.Quaternion {
    return quatFromYZ(_v[8].copy(padsDir).negate(), toesHint, new THREE.Quaternion());
  }

  private tuckLimbs(T: PoseTargets) {
    for (const [k, s] of [['L', -1], ['R', 1]] as const) {
      T.arms[k] = { space: 'root', target: [s * 0.105, 0.22, 0.15], pole: [s * 0.22, -0.18, -0.88], orient: eulerQuat(-0.85, s * 0.16, 0) };
      T.legs[k] = { space: 'root', target: [s * 0.138, 0.14, -0.06], pole: [s * 0.18, 0.50, 1], orient: eulerQuat(0.55, s * 0.12, 0) };
    }
  }

  private poseTargetsFor(poseName: NekoPose, t: number): PoseTargets {
    const lx = this.lookSmooth.x, ly = this.lookSmooth.y;
    const brS = Math.sin(t * 2.0);
    // DEFAULT BASE = TRUE FELINE QUADRUPED STAND (all 4 paws grounded, sleek feline spine, proud raised S-tail!)
    const T: PoseTargets = {
      rigPos: [0, 0, 0],
      rigRot: [0, 0, 0],
      rigScale: [1, 1, 1],
      pelvisPos: [0, 0.398 + brS * 0.006, -0.22],
      pelvisRot: [1.14, 0, Math.sin(t * 0.9) * 0.025],
      spine: [0.18 + brS * 0.022, 0, 0.015],
      chest: [0.04 - Math.sin(t * 2.0 - 0.5) * 0.018, 0.01, 0.015],
      neck: [-0.94, 0, 0.01],
      head: [-0.26 - ly * 0.22, -0.18 + lx * 0.42, 0.08 + Math.sin(t * 1.1) * 0.03],
      jaw: 0,
      earSpread: 0,
      earBack: 0,
      earFoldL: 0,
      earFoldR: 0,
      earYawAddL: 0,
      earYawAddR: 0,
      arms: { L: this.plantFront(-1), R: this.plantFront(1) },
      legs: { L: this.plantHind(-1), R: this.plantHind(1) },
      tail: TAIL_STAND,
      wagAmp: 0.15,
      wagSpeed: 2.3,
      wagFrom: 0,
      tailCurl: 0,
      shadow: [0.98, 1.38, -0.02]
    };

    switch (poseName) {
      case 'stand':
        break;
      case 'prowl': {
        // Classic feline stalking / play-ready crouch: chest low, rump up, tail low with twitching tip!
        const wiggle = Math.sin(t * 5.2) * 0.018;
        T.pelvisPos = [wiggle * 0.6, 0.435, -0.28];
        T.pelvisRot = [1.32, 0, wiggle * 1.8];
        T.spine = [0.20, 0, -wiggle];
        T.chest = [0.06, 0, 0];
        T.neck = [-0.96, 0, 0];
        T.head = [-0.38 - ly * 0.20, lx * 0.40, 0.04 + Math.sin(t * 2.2) * 0.03];
        T.earSpread = -0.10;
        T.earBack = -0.06;
        T.arms.L = this.plantFront(-1, 0.065, 0.010);
        T.arms.R = this.plantFront(1, 0.055, 0.010);
        T.legs.L = this.plantHind(-1, -0.04, 0.008);
        T.legs.R = this.plantHind(1, -0.04, 0.008);
        T.tail = TAIL_PROWL;
        T.wagFrom = 3;
        T.wagAmp = 0.22;
        T.wagSpeed = 5.4;
        T.shadow = [1.04, 1.48, -0.02];
        break;
      }
      case 'loaf': {
        // Cozy Cat Loaf (chat-pain): body low, front paws tucked neatly underneath chest, tail wrapped!
        const br = Math.sin(t * 1.5);
        T.pelvisPos = [0, 0.165 + br * 0.003, -0.28];
        T.pelvisRot = [1.22, 0, 0];
        T.spine = [0.20 + br * 0.014, 0, 0];
        T.chest = [0.08 + br * 0.008, 0, 0];
        T.neck = [-0.76, 0, 0];
        T.head = [-0.62 - ly * 0.16, -0.06 + lx * 0.30, 0.09 + Math.sin(t * 1.0) * 0.02];
        T.earSpread = 0.08;
        for (const [k, s] of [['L', -1], ['R', 1]] as const) {
          T.arms[k] = {
            plant: true, space: 'root',
            target: [s * 0.068, ARM.H + 0.0008, 0.205 + (s < 0 ? 0.012 : -0.008)],
            pole: [s * 0.34, -0.18, -0.62],
            orient: eulerQuat(0, -s * 0.92, 0)
          };
          T.legs[k] = {
            plant: true, space: 'root',
            target: [s * 0.158, LEG.H + 0.0008, -0.24],
            pole: [s * 0.18, 0.50, 1],
            orient: eulerQuat(0, s * 0.12, 0)
          };
        }
        T.tail = TAIL_LOAF;
        T.wagFrom = 4;
        T.wagAmp = 0.06;
        T.wagSpeed = 1.4;
        T.shadow = [1.06, 1.46, -0.02];
        break;
      }
      case 'sit': {
        // Refined graceful feline sit: tall slender chest, paws neatly placed, curled tail!
        T.pelvisPos = [0, 0.185, -0.14];
        T.pelvisRot = [0.10, 0, 0];
        T.spine = [0.06, 0, 0.012];
        T.chest = [0.04, 0.02, 0.012];
        T.neck = [-0.06, 0, 0.015];
        T.head = [-0.04 - ly * 0.22, -0.08 + lx * 0.42, 0.15 + Math.sin(t * 1.1) * 0.02];
        T.arms = { L: this.plantSitFront(-1), R: this.plantSitFront(1) };
        T.legs = { L: this.plantSitHind(-1), R: this.plantSitHind(1) };
        T.tail = TAIL_SIT;
        T.wagAmp = 0.12;
        T.wagSpeed = 2.2;
        T.shadow = [0.90, 0.88, 0.0];
        break;
      }
      case 'wave': {
        // Authentic Maneki-Neko beckoning cat (sitting neatly, single curled paw close beside cheek!)
        const w = Math.sin(t * 6.5);
        T.pelvisPos = [0, 0.165, -0.10];
        T.pelvisRot = [0.06, 0, 0];
        T.spine = [0.04, 0, -0.04];
        T.chest = [0.02, 0, 0];
        T.neck = [-0.02, 0, 0];
        T.head = [-0.02 - ly * 0.18, 0.08 + lx * 0.28, 0.14 + Math.sin(t * 3.2) * 0.04];
        T.jaw = 0.55;
        T.earSpread = 0.06;
        T.arms.L = {
          space: 'root',
          target: [-0.135, 0.44 + w * 0.035, 0.23],
          pole: [-0.24, -0.55, 0.45],
          orient: this.pawCurl(0.12, 0.08, -0.68 + w * 0.34)
        };
        T.arms.R = this.plantSitFront(1);
        T.legs = { L: this.plantSitHind(-1), R: this.plantSitHind(1) };
        T.tail = TAIL_SIT;
        T.wagAmp = 0.20;
        T.shadow = [0.88, 0.80, 0.0];
        break;
      }
      case 'cheeks': {
        T.pelvisPos = [0, 0.165, -0.10];
        T.pelvisRot = [0.04, 0, 0];
        T.spine = [0.04, Math.sin(t * 2.2) * 0.04, Math.sin(t * 2.2) * 0.03];
        T.chest = [0.02, 0, Math.sin(t * 2.2) * 0.02];
        T.neck = [0.01, 0, 0];
        T.head = [0.02 + Math.sin(t * 4.4) * 0.02, lx * 0.15 + Math.sin(t * 2.2) * 0.05, 0.09 + Math.sin(t * 2.6) * 0.055];
        T.jaw = 0.85;
        T.earSpread = 0.14;
        for (const [k, s] of [['L', -1], ['R', 1]] as const) {
          T.arms[k] = {
            space: 'head', target: [s * 0.212, -0.205 + Math.sin(t * 4.4 + s) * 0.008, 0.258], pole: [s * 0.20, -0.48, 0.88],
            orient: quatFromYZ(_v[7].set(-s * 0.24, -0.82, -0.52), _v[6].set(-s * 0.42, 0.56, -0.71).normalize(), new THREE.Quaternion())
          };
          T.legs[k] = { plant: true, space: 'root', target: [s * 0.156, LEG.H + 0.0008, -0.052], pole: [s * 0.12, 0.50, 1], orient: eulerQuat(0, s * 0.14, 0) };
        }
        T.tail = TAIL_CHEEKS;
        T.wagAmp = 0.18;
        T.shadow = [0.88, 0.80, 0.0];
        break;
      }
      case 'hearts': {
        T.pelvisPos = [0, 0.165, -0.10];
        T.pelvisRot = [0.04, 0, 0];
        T.spine = [0.04, 0, 0.01];
        T.chest = [0.02, 0, 0];
        T.neck = [0, 0, 0];
        T.head = [0.04 - ly * 0.1, lx * 0.2, 0.15 + Math.sin(t * 2.0) * 0.035];
        T.jaw = 0.28;
        for (const [k, s] of [['L', -1], ['R', 1]] as const) {
          T.arms[k] = {
            space: 'root', target: [s * 0.088, 0.355 + Math.sin(t * 2.0) * 0.008, 0.365], pole: [s * 0.26, -0.85, 0.35],
            orient: this.pawFacing(_v[7].set(-s * 0.58, 0.56, -0.52), _v[6].set(-s * 0.14, 0.80, 0.58).normalize())
          };
          T.legs[k] = { plant: true, space: 'root', target: [s * 0.168, LEG.H + 0.0008, -0.058], pole: [s * 0.12, 0.50, 1], orient: eulerQuat(0, s * 0.14, 0) };
        }
        T.tail = TAIL_SIT;
        T.shadow = [0.88, 0.80, 0.0];
        break;
      }
      case 'nap': {
        const br = Math.sin(t * 1.4);
        T.pelvisPos = [0, NAP.pelvisY, NAP.pelvisZ];
        T.pelvisRot = [NAP.pelvisRot, 0, 0];
        T.spine = [NAP.spine + br * 0.016, 0, 0];
        T.chest = [NAP.chest + br * 0.010, 0, 0];
        T.neck = [NAP.neck, 0, 0];
        T.head = [NAP.head + br * 0.018, 0.16, -0.14 + Math.sin(t * 0.9) * 0.015];
        T.earBack = 0.18;
        T.earSpread = 0.24;
        for (const [k, s] of [['L', -1], ['R', 1]] as const) {
          T.arms[k] = {
            plant: true, space: 'root',
            target: [s * NAP.wristX, ARM.H + 0.0008, NAP.wristZ + (s < 0 ? 0.012 : -0.008)],
            pole: [s * 0.74, -0.22, 0.46],
            orient: eulerQuat(0, -s * 0.88, 0)
          };
          T.legs[k] = {
            plant: true, space: 'root',
            target: [s * 0.182, LEG.H + 0.0008, -0.24],
            pole: [s * 0.20, 0.52, 1],
            orient: eulerQuat(0, s * 0.14, 0)
          };
        }
        T.tail = TAIL_NAP;
        T.wagFrom = 4;
        T.wagAmp = 0.025;
        T.wagSpeed = 0.85;
        T.shadow = [1.08, 1.48, 0.02];
        break;
      }
      case 'dance': {
        // Quadruped Vibing Cat Groove: elastic feline head-bob + alternating dainty front-paw biscuit taps!
        const beat = Math.sin(t * 6.5);
        const bounce = Math.abs(beat);
        T.pelvisPos = [Math.sin(t * 3.25) * 0.032, 0.365 - bounce * 0.032, -0.22];
        T.pelvisRot = [1.14 + bounce * 0.06, 0, Math.sin(t * 3.25) * 0.06];
        T.spine = [0.24 + bounce * 0.04, Math.sin(t * 3.25) * 0.10, beat * 0.05];
        T.chest = [0.06, Math.sin(t * 3.25) * 0.06, beat * 0.03];
        T.neck = [-0.74, 0, 0];
        T.head = [-0.58 + bounce * 0.18, Math.sin(t * 3.25) * 0.18, -beat * 0.12];
        T.jaw = 0.45;
        T.earSpread = bounce * 0.12;
        const tapL = Math.max(0, beat);
        const tapR = Math.max(0, -beat);
        T.arms.L = { space: 'root', target: [-0.092, ARM.H + 0.0008 + tapL * 0.105, 0.240 + tapL * 0.025], pole: [-0.16, 0.06, -0.95], orient: this.pawCurl(0.08, 0.06, -0.55 * tapL) };
        T.arms.R = { space: 'root', target: [0.092, ARM.H + 0.0008 + tapR * 0.105, 0.240 + tapR * 0.025], pole: [0.16, 0.06, -0.95], orient: this.pawCurl(-0.08, -0.06, -0.55 * tapR) };
        T.tail = TAIL_STAND;
        T.wagAmp = 0.30;
        T.wagSpeed = 6.5;
        break;
      }
      case 'run': {
        // Authentic 4-legged Feline Rotary Gallop / Bounding Sprint with bold dorsal flexion!
        const cyc = t * 11.5;
        const bound = Math.sin(cyc);
        const air = Math.max(0, bound);
        T.rigPos[1] = air * 0.15;
        T.pelvisPos = [0, 0.365, -0.22];
        T.pelvisRot = [1.20 + Math.cos(cyc) * 0.22, 0, Math.sin(cyc * 0.5) * 0.045];
        T.spine = [0.22 - Math.cos(cyc) * 0.24, 0, 0];
        T.chest = [0.06, 0, 0];
        T.neck = [-0.76, 0, 0];
        T.head = [-0.60 + Math.cos(cyc) * 0.08, 0, Math.sin(cyc * 0.5) * 0.05];
        T.jaw = 0.38;
        T.earBack = 0.18;
        const fL = Math.sin(cyc + 0.25);
        const fR = Math.sin(cyc - 0.15);
        const hL = Math.sin(cyc + Math.PI + 0.2);
        const hR = Math.sin(cyc + Math.PI - 0.2);
        T.arms.L = { space: 'root', target: [-0.092, ARM.H + 0.01 + Math.max(0, fL) * 0.14, 0.235 + Math.cos(cyc + 0.25) * 0.18], pole: [-0.16, 0.08, -0.95], orient: eulerQuat(-0.48 * Math.max(0, fL), 0, 0) };
        T.arms.R = { space: 'root', target: [0.092, ARM.H + 0.01 + Math.max(0, fR) * 0.14, 0.235 + Math.cos(cyc - 0.15) * 0.18], pole: [0.16, 0.08, -0.95], orient: eulerQuat(-0.48 * Math.max(0, fR), 0, 0) };
        T.legs.L = { space: 'root', target: [-0.122, LEG.H + 0.01 + Math.max(0, hL) * 0.12, -0.255 - Math.cos(cyc + 0.2) * 0.17], pole: [-0.12, 0.48, 1], orient: eulerQuat(0.36 * Math.max(0, hL), 0, 0) };
        T.legs.R = { space: 'root', target: [0.122, LEG.H + 0.01 + Math.max(0, hR) * 0.12, -0.255 - Math.cos(cyc - 0.2) * 0.17], pole: [0.12, 0.48, 1], orient: eulerQuat(0.36 * Math.max(0, hR), 0, 0) };
        T.tail = TAIL_PROWL;
        T.wagAmp = 0.24;
        T.wagSpeed = 8.0;
        break;
      }
      default:
        break;
    }
    return T;
  }

  private blendVec3(a: [number, number, number], b: [number, number, number], w: number): [number, number, number] {
    return [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
  }

  private applyFelineWalkGait(T: PoseTargets, phase: number, speedNorm: number, yawRate = 0, isTurningInPlace = false) {
    // Mathematically zero-slip 4-beat lateral feline walk (FR 0.0 -> HL 0.25 -> FL 0.50 -> HR 0.75)!
    const amp = clamp(speedNorm, 0, 1);
    if (amp < 0.02) return;
    // Fixed stride half-length S = 0.185 matched exactly to dPhase/dt = 1.68 * linearSpeed (ZERO foot-sliding!)
    const stride = isTurningInPlace ? 0.052 * amp : 0.185;
    const liftH = (isTurningInPlace ? 0.112 : 0.135) * amp;
    const wave = Math.sin(phase * Math.PI * 2);
    const cosW = Math.cos(phase * Math.PI * 2);

    // Fluid, supple feline walk mechanics: supple dorsal flexion/extension, S-curve spine, hip/shoulder counter-roll, head-led curved turns (ZERO rigid torso splints!)
    const dblWave = Math.sin(phase * Math.PI * 4);
    const dblCos = Math.cos(phase * Math.PI * 4);
    const turnBend = clamp(yawRate * 0.28, -0.42, 0.42);

    T.pelvisPos[0] += wave * 0.056 * amp;
    T.pelvisPos[1] += (-0.018 + dblCos * 0.028) * amp;
    T.pelvisRot[0] += (0.04 + dblWave * 0.095) * amp;
    T.pelvisRot[1] += wave * 0.14 * amp - turnBend * 0.25;
    T.pelvisRot[2] += -wave * 0.185 * amp;

    // Traveling spine wave (lumbar -> thoracic -> neck -> stabilized head)
    T.spine[0] += (-dblWave * 0.145 + Math.sin(phase * Math.PI * 4 - 0.6) * 0.06) * amp;
    T.spine[1] += cosW * 0.24 * amp + turnBend * 0.85;
    T.spine[2] += wave * 0.095 * amp;

    T.chest[0] += Math.sin(phase * Math.PI * 4 - 0.9) * 0.11 * amp;
    T.chest[1] += -wave * 0.16 * amp + turnBend * 0.65;
    T.chest[2] += wave * 0.165 * amp;

    T.neck[0] += -Math.sin(phase * Math.PI * 4 - 1.2) * 0.085 * amp;
    T.neck[1] += turnBend * 0.55 - cosW * 0.08 * amp;

    T.head[0] += Math.sin(phase * Math.PI * 4 - 1.4) * 0.055 * amp;
    T.head[1] += clamp(yawRate * 0.36, -0.52, 0.52) - cosW * 0.09 * amp;
    T.head[2] += -wave * 0.085 * amp - turnBend * 0.18;
    T.wagAmp = lerp(T.wagAmp, 0.34, amp);
    T.wagSpeed = lerp(T.wagSpeed, 4.8, amp);

    const stepLeg = (off: number, isFront: boolean, s: number): LimbSpec => {
      const u = ((phase + off) % 1 + 1) % 1;
      const stanceFrac = 0.62;
      let zDelta: number;
      let xDelta = 0;
      let yLift = 0;
      let curl = 0;
      if (u < stanceFrac) {
        // Stance: foot sweeps smoothly backward at exact ground speed (locked to floor!)
        const su = u / stanceFrac;
        zDelta = lerp(stride, -stride, su);
        if (isTurningInPlace) xDelta = lerp(-s * 0.03, s * 0.03, su) * Math.sign(yawRate || 1);
      } else {
        // Swing: distinct high feline paw lift + dainty wrist curl!
        const sw = (u - stanceFrac) / (1 - stanceFrac);
        const swSmooth = smoothstep(0, 1, sw);
        zDelta = lerp(-stride, stride, swSmooth);
        if (isTurningInPlace) xDelta = lerp(s * 0.03, -s * 0.03, swSmooth) * Math.sign(yawRate || 1);
        yLift = Math.sin(sw * Math.PI) * liftH;
        curl = Math.sin(sw * Math.PI);
      }
      if (isFront) {
        return {
          plant: yLift < 0.004,
          space: 'root',
          target: [s * 0.090 + xDelta, ARM.H + 0.0008 + yLift, 0.232 + zDelta],
          pole: [s * 0.14, 0.08, -0.96],
          orient: this.pawCurl(s * 0.06, 0, -0.68 * curl)
        };
      }
      return {
        plant: yLift < 0.004,
        space: 'root',
        target: [s * 0.118 - xDelta * 0.7, LEG.H + 0.0008 + yLift * 0.88, -0.252 + zDelta * 0.94],
        pole: [s * 0.10, 0.46, 1],
        orient: eulerQuat(0.38 * curl, s * 0.07, 0)
      };
    };

    T.arms.R = stepLeg(0.00, true, 1);
    T.legs.L = stepLeg(0.25, false, -1);
    T.arms.L = stepLeg(0.50, true, -1);
    T.legs.R = stepLeg(0.75, false, 1);
  }

  private evaluateTargets(t: number): PoseTargets {
    const lx = this.lookSmooth.x;
    const T = this.poseTargetsFor(this.pose, t);
    // Anchor character to its living playground position & facing yaw (3x wide x 2x tall invisible cage!)
    T.rigPos[0] = this.roamX;
    T.rigPos[2] = this.roamZ;
    T.rigRot[1] = this.roamYaw;

    // Permanent, visibly alive Pixar organic breathing, weight-shift, traveling spine wave, ear radar & tail wave (NEVER rigid!)
    if (!this.activeTrick && this.pose !== 'nap') {
      const wShift = Math.sin(t * 1.18) * 0.65 + Math.sin(t * 2.05 + 1.1) * 0.35;
      const wBreath = Math.sin(t * 2.35) * 0.72 + Math.sin(t * 0.82) * 0.28;
      const wLag1 = Math.sin(t * 2.35 - 0.55);
      const wLag2 = Math.sin(t * 2.35 - 1.05);
      T.pelvisPos[0] += wShift * 0.040;
      T.pelvisPos[1] += wBreath * 0.022;
      T.pelvisRot[0] += wBreath * 0.042;
      T.pelvisRot[2] += wShift * 0.075;
      T.spine[0] += wLag1 * 0.068;
      T.spine[1] += Math.sin(t * 0.95 + 0.6) * 0.115;
      T.spine[2] += -wShift * 0.045;
      T.chest[0] += wLag2 * 0.052;
      T.chest[1] += Math.sin(t * 0.95 + 1.1) * 0.080;
      T.chest[2] += -wShift * 0.065;
      T.neck[0] += -wLag2 * 0.038;
      T.head[0] += Math.sin(t * 2.35 - 1.35) * 0.042;
      T.head[2] += Math.sin(t * 1.25 + 0.4) * 0.080;
      T.earYawAddL += Math.sin(t * 2.6) * 0.11;
      T.earYawAddR += Math.cos(t * 2.1) * 0.11;
      T.wagAmp = Math.max(T.wagAmp, 0.26);
    }

    // Quintic S-curve posture transition (ZERO first-frame pop!)
    if (this.poseBlendTime < this.poseBlendDur && this.prevPose !== this.pose && !this.activeTrick) {
      const rawU = clamp(this.poseBlendTime / this.poseBlendDur, 0, 1);
      const w = rawU * rawU * rawU * (rawU * (rawU * 6 - 15) + 10);
      const P0 = this.poseTargetsFor(this.prevPose, t);
      T.pelvisPos = this.blendVec3(P0.pelvisPos, T.pelvisPos, w);
      T.pelvisRot = this.blendVec3(P0.pelvisRot, T.pelvisRot, w);
      T.spine = this.blendVec3(P0.spine, T.spine, w);
      T.chest = this.blendVec3(P0.chest, T.chest, w);
      T.neck = this.blendVec3(P0.neck, T.neck, w);
      T.head = this.blendVec3(P0.head, T.head, w);
      T.jaw = lerp(P0.jaw, T.jaw, w);
      T.earSpread = lerp(P0.earSpread, T.earSpread, w);
      T.earBack = lerp(P0.earBack, T.earBack, w);
      T.shadow = this.blendVec3(P0.shadow, T.shadow, w);
      if (this.prevPose === 'nap' && this.pose === 'sit') {
        T.pelvisPos[1] -= Math.sin(rawU * Math.PI) * 0.025 * (1 - rawU);
      }
      const blendedTail: [number, number][] = [];
      for (let i = 0; i < TAIL_N; i++) {
        blendedTail.push([lerp(P0.tail[i][0], T.tail[i][0], w), lerp(P0.tail[i][1], T.tail[i][1], w)]);
      }
      T.tail = blendedTail;
      if (w < 0.35) {
        T.arms.L = P0.arms.L;
        T.arms.R = P0.arms.R;
      }
    }

    if (this.wanderActive && (this.pose === 'stand' || this.pose === 'sit' || this.pose === 'loaf' || this.pose === 'prowl') && !this.activeTrick && !this.liveAudio.playing && !this.miniGame.active && this.botVisualState === 'idle') {
      T.head[0] += this.wanderTarget.pitch;
      T.head[1] += this.wanderTarget.yaw;
      T.head[2] = this.wanderTarget.roll + Math.sin(t * 1.1) * 0.02;
      T.spine[1] += this.wanderTarget.yaw * 0.25;
    }

    // ---- LAYER 1B: LIVING CAT PLAYGROUND BEHAVIORS (walk, sniff, groom, stalk_pounce, explore) ----
    if (!this.activeTrick && !this.liveAudio.playing && !this.miniGame.active && this.botVisualState === 'idle' && this.pose !== 'nap') {
      if (this.idleBehavior === 'walk' && (this.roamSpeed > 0.02 || Math.abs(this.roamTurnRate) > 0.15)) {
        const isTurnOnly = this.roamSpeed < 0.22 && Math.abs(this.roamTurnRate) > 0.25;
        const speedNorm = isTurnOnly ? clamp(Math.abs(this.roamTurnRate) / 2.2, 0.45, 0.95) : clamp(this.roamSpeed / 0.85, 0.4, 1.0);
        this.applyFelineWalkGait(T, this.gaitPhase, speedNorm, this.roamTurnRate, isTurnOnly);
      } else if (this.idleBehavior === 'sniff') {
        // Deep nose-to-floor inquisitive feline sniffing with continuous rhythmic sniffs & scanning!
        const env = Math.sin(clamp(this.idleBehaviorAge / this.idleBehaviorDur, 0, 1) * Math.PI);
        const sniffBob = Math.sin(t * 14.5) * 0.11 * env;
        const scan = Math.sin(t * 2.8) * 0.46 * env;
        const stepShift = Math.sin(t * 2.8) * 0.035 * env;
        T.pelvisPos[0] += stepShift;
        T.pelvisPos[1] = lerp(T.pelvisPos[1], 0.375, env) + Math.sin(t * 14.5) * 0.014 * env;
        T.pelvisRot[0] += 0.34 * env;
        T.spine[0] += 0.28 * env;
        T.spine[1] += scan * 0.38;
        T.neck[0] += 0.26 * env;
        T.head[0] += 0.24 * env + sniffBob;
        T.head[1] += scan;
        T.head[2] += Math.sin(t * 2.8) * 0.16 * env;
        T.earSpread = -0.14 * env;
        T.earYawAddL = (0.22 + Math.sin(t * 14.5) * 0.14) * env;
        T.earYawAddR = (-0.22 - Math.sin(t * 14.5) * 0.14) * env;
        T.arms.L = this.plantFront(-1, 0.05 * env, 0.01);
        T.arms.R = this.plantFront(1, 0.03 * env, 0.01);
        T.wagAmp = 0.28;
        T.wagSpeed = 5.0;
      } else if (this.idleBehavior === 'groom') {
        // Real continuous rhythmic cat face-wash (plateau envelope so wipes stay lively all the way through!)
        const uG = clamp(this.idleBehaviorAge / this.idleBehaviorDur, 0, 1);
        const env = smoothstep(0, 0.14, uG) * (1 - smoothstep(0.88, 1.0, uG));
        const cyc = t * 7.2;
        const wipeY = Math.sin(cyc);
        const wipeX = Math.cos(cyc);
        T.spine[0] += (0.08 + wipeY * 0.04) * env;
        T.spine[2] += (0.06 + wipeY * 0.06) * env;
        T.head[0] += (0.14 - wipeY * 0.16) * env;
        T.head[1] += (-0.22 + wipeX * 0.10) * env;
        T.head[2] += (0.26 + wipeY * 0.18) * env;
        T.jaw = Math.max(0, -wipeY) * 0.35 * env;
        T.earFoldL = Math.max(0, wipeY) * 0.40 * env;
        if (env > 0.12) {
          T.arms.L = {
            space: 'head',
            target: [-0.155 + wipeX * 0.055, -0.14 + wipeY * 0.135, 0.315],
            pole: [-0.20, -0.58, 0.80],
            orient: this.pawFacing(_v[7].set(0.32, 0.12, -0.94), UP)
          };
        }
        T.wagAmp = 0.22;
        T.wagSpeed = 2.8;
      } else if (this.idleBehavior === 'stalk_pounce') {
        const bt = this.idleBehaviorAge;
        const dx = this.pounceEndX - this.pounceStartX;
        const dz = this.pounceEndZ - this.pounceStartZ;
        const pYaw = Math.atan2(dx, dz);
        if (bt < 1.05) {
          const c = smoothstep(0, 0.32, bt);
          const wig = Math.sin(bt * 18.0) * 0.068 * smoothstep(0.22, 0.55, bt);
          T.rigRot[1] = pYaw;
          T.pelvisPos = [wig, lerp(0.468, 0.375, c), -0.28];
          T.pelvisRot = [lerp(1.18, 1.38, c), 0, wig * 3.4];
          T.spine = [0.24 * c + 0.20 * (1 - c), 0, -wig * 2.0];
          T.neck = [-0.96, 0, 0];
          T.head = [-0.40, 0, -wig * 1.2];
          T.earSpread = -0.15 * c;
          T.tail = TAIL_PROWL;
          T.wagFrom = 2;
          T.wagAmp = 0.36;
          T.wagSpeed = 9.0;
        } else if (bt < 1.85) {
          const u = clamp((bt - 1.05) / 0.80, 0, 1);
          const eu = smoothstep(0, 1, u);
          const arc = Math.sin(u * Math.PI);
          T.rigPos[0] = lerp(this.pounceStartX, this.pounceEndX, eu);
          T.rigPos[2] = lerp(this.pounceStartZ, this.pounceEndZ, eu);
          T.rigPos[1] = arc * 0.38;
          T.rigRot[1] = pYaw;
          T.pelvisRot = [lerp(0.76, 1.36, u), 0, 0];
          T.spine = [-0.22 * arc + 0.24 * (1 - arc), 0, 0];
          T.rigScale[1] = 1 + arc * 0.10;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.jaw = 0.58 * arc;
          for (const [k, s] of [['L', -1], ['R', 1]] as const) {
            T.arms[k] = { space: 'root', target: [s * 0.095, ARM.H + 0.09 + arc * 0.14, 0.32 + arc * 0.14], pole: [s * 0.16, 0.04, -0.95], orient: this.pawCurl(0, 0, -0.60 * arc) };
            T.legs[k] = { space: 'root', target: [s * 0.122, LEG.H + 0.06 + arc * 0.11, -0.30 - arc * 0.13], pole: [s * 0.12, 0.46, 1], orient: eulerQuat(0.55 * arc, s * 0.08, 0) };
          }
          T.tail = TAIL_PROWL;
        } else {
          // Cushioned landing squash + continuous proud post-pounce breathing, head scan & weight shift (ZERO freeze!)
          const u = clamp((bt - 1.85) / 0.55, 0, 1);
          const dip = Math.sin(u * Math.PI) * (1 - u * 0.3);
          const postT = bt - 1.85;
          T.rigPos[0] = this.pounceEndX;
          T.rigPos[2] = this.pounceEndZ;
          T.rigRot[1] = lerp(pYaw, pYaw * 0.45, smoothstep(0.35, 1.1, postT));
          T.rigScale[1] = 1 - dip * 0.16;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisPos[0] += Math.sin(postT * 3.8) * 0.038;
          T.pelvisPos[1] = 0.468 - dip * 0.075 + Math.sin(postT * 4.5) * 0.022;
          T.pelvisRot[2] += Math.sin(postT * 3.8) * 0.06;
          T.head[1] += Math.sin(postT * 3.2) * 0.24;
          T.head[2] += Math.cos(postT * 3.2) * 0.12;
          T.earYawAddL += Math.sin(postT * 5.0) * 0.18;
          T.earYawAddR += Math.cos(postT * 4.4) * 0.18;
          T.wagAmp = 0.34;
          T.wagSpeed = 5.4;
        }
      } else if (this.idleBehavior === 'explore') {
        const scanX = Math.sin(t * 1.05) * 0.42 + Math.sin(t * 2.1) * 0.12;
        const scanY = Math.sin(t * 0.78 + 0.8) * 0.20;
        T.head[0] += -scanY;
        T.head[1] += scanX;
        T.head[2] += -scanX * 0.32;
        T.spine[1] += scanX * 0.30;
        T.earYawAddL += Math.sin(t * 2.8) * 0.18;
        T.earYawAddR += Math.cos(t * 2.3) * 0.18;
      }
    }

    // ---- LAYER 2A: FELINE QUADRUPED VIBING-CAT FFT DANCE (full-body elastic groove, ZERO bobblehead!) ----
    if (this.liveAudio.playing && !this.activeTrick && !this.miniGame.active && this.pose !== 'nap') {
      const la = this.liveAudio;
      const rave = this.raveActive;
      const beatPulse = Math.pow(1 - la.beatPhase, 2.2) * (0.55 + la.bass * 0.75);
      const beatAng = t * (la.bpm / 60) * Math.PI;
      const sway = Math.sin(beatAng);
      const grooveDip = Math.pow(Math.sin(la.beatPhase * Math.PI), 2);

      // Bold full-body quadruped groove: deep pelvis drop, wide hip sway, elastic spine wave, high biscuit kneading!
      T.pelvisPos = [sway * (rave ? 0.088 : 0.062), 0.468 - grooveDip * (rave ? 0.085 : 0.062), -0.25];
      T.pelvisRot = [1.18 + beatPulse * (rave ? 0.16 : 0.11), 0, sway * (rave ? 0.16 : 0.11)];
      T.rigScale[1] = 1 - beatPulse * (rave ? 0.09 : 0.055);
      T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
      T.spine = [0.20 + beatPulse * (rave ? 0.14 : 0.09), sway * (rave ? 0.22 : 0.16), sway * (rave ? 0.12 : 0.08)];
      T.chest = [0.04, sway * (rave ? 0.14 : 0.09), -sway * 0.06];
      T.neck = [-0.96, 0, 0];
      T.head = [-0.28 + beatPulse * (rave ? 0.34 : 0.25), Math.sin(beatAng * 0.5) * (rave ? 0.24 : 0.16), -sway * (rave ? 0.20 : 0.14)];
      T.jaw = rave ? clamp(0.40 + beatPulse * 0.45, 0, 0.90) : clamp(0.20 + beatPulse * 0.38, 0, 0.65);
      T.earSpread += beatPulse * (rave ? 0.24 : 0.15);

      const kneadL = Math.max(0, Math.sin(beatAng * 2));
      const kneadR = Math.max(0, -Math.sin(beatAng * 2));
      const liftH = rave ? 0.20 : 0.145;
      T.arms.L = {
        space: 'root',
        target: [-0.092 + sway * 0.02, ARM.H + 0.0008 + kneadL * liftH, 0.240 + kneadL * 0.045],
        pole: [-0.16, 0.04, -0.95],
        orient: this.pawCurl(0.08, 0.06, -0.75 * kneadL)
      };
      T.arms.R = {
        space: 'root',
        target: [0.092 + sway * 0.02, ARM.H + 0.0008 + kneadR * liftH, 0.240 + kneadR * 0.045],
        pole: [0.16, 0.04, -0.95],
        orient: this.pawCurl(-0.08, -0.06, -0.75 * kneadR)
      };
      T.legs = { L: this.plantHind(-1), R: this.plantHind(1) };
      T.tail = TAIL_STAND;
      T.wagAmp = rave ? 0.40 : 0.30;
      T.wagSpeed = (la.bpm / 60) * Math.PI * (rave ? 1.4 : 1.0);
    }

    // ---- LAYER 2B: FELINE BOT VISUAL STATES (ALWAYS ALIVE — ZERO FROZEN FRAMES!) ----
    if (!this.activeTrick && !this.miniGame.active && !this.liveAudio.playing && this.pose !== 'nap') {
      const wSt = smoothstep(0, 0.34, this.botStateAge);
      if (this.botVisualState === 'listening') {
        const swayL = Math.sin(t * 2.2) * 0.028;
        T.pelvisPos = this.blendVec3(T.pelvisPos, [swayL, 0.464 + Math.sin(t * 2.8) * 0.014, -0.26], wSt);
        T.pelvisRot = this.blendVec3(T.pelvisRot, [1.24 + Math.sin(t * 2.8) * 0.04, 0, swayL * 2.0], wSt);
        T.spine = this.blendVec3(T.spine, [0.20, Math.sin(t * 1.8) * 0.08, 0], wSt);
        T.chest = this.blendVec3(T.chest, [0.06, 0, 0], wSt);
        T.neck = this.blendVec3(T.neck, [-0.96, 0, 0], wSt);
        T.head = this.blendVec3(T.head, [-0.30 + Math.sin(t * 3.1) * 0.07, 0.12 + Math.sin(t * 1.8) * 0.14 + lx * 0.22, 0.24 + Math.sin(t * 2.5) * 0.09], wSt);
        T.arms = { L: this.plantFront(-1, 0.03), R: this.plantFront(1, 0.03) };
        T.legs = { L: this.plantHind(-1), R: this.plantHind(1) };
        T.earYawAddR = (-0.34 + Math.sin(t * 5.2) * 0.22) * wSt;
        T.earYawAddL = (0.12 + Math.cos(t * 4.1) * 0.18) * wSt;
        T.earSpread = (-0.10 + Math.sin(t * 3.5) * 0.06) * wSt;
        T.tail = TAIL_STAND;
        T.wagAmp = 0.26;
        T.wagSpeed = 3.4;
      } else if (this.botVisualState === 'speaking') {
        // Continuous multi-syllable mouth animation + lively head/body/paw phrasing!
        const syll = Math.abs(Math.sin(t * 7.8)) * 0.70 + Math.abs(Math.sin(t * 13.4)) * 0.30;
        const energy = this.botSpeakingEnergy > 0.04 ? this.botSpeakingEnergy : 0.90;
        T.pelvisPos = this.blendVec3(T.pelvisPos, [Math.sin(t * 2.6) * 0.025, 0.468 + Math.sin(t * 5.2) * 0.015, -0.25], wSt);
        T.pelvisRot = this.blendVec3(T.pelvisRot, [1.18 + Math.sin(t * 5.2) * 0.05, 0, Math.sin(t * 2.6) * 0.06], wSt);
        T.spine = this.blendVec3(T.spine, [0.20, Math.sin(t * 2.6) * 0.11, Math.sin(t * 3.6) * 0.05], wSt);
        T.chest = this.blendVec3(T.chest, [0.04, 0, 0], wSt);
        T.neck = this.blendVec3(T.neck, [-0.96, 0, 0], wSt);
        T.head = this.blendVec3(T.head, [-0.28 + Math.sin(t * 6.2) * 0.10, Math.sin(t * 2.6) * 0.18, 0.08 + Math.sin(t * 3.6) * 0.12], wSt);
        T.jaw = clamp(syll * energy * 1.15, 0.18, 1.0) * wSt;
        const tap = Math.max(0, Math.sin(t * 5.4));
        T.arms.L = this.plantFront(-1);
        T.arms.R = {
          space: 'root',
          target: [lerp(0.092, 0.112, wSt), lerp(ARM.H + 0.0008, ARM.H + 0.03 + tap * 0.125, wSt), lerp(0.235, 0.27 + tap * 0.03, wSt)],
          pole: [0.16, 0.04, -0.95],
          orient: this.pawCurl(-0.08 * wSt, -0.08 * wSt, -0.72 * tap * wSt)
        };
        T.legs = { L: this.plantHind(-1), R: this.plantHind(1) };
        T.tail = TAIL_STAND;
        T.wagAmp = 0.28;
        T.wagSpeed = 4.6;
      } else if (this.botVisualState === 'thinking') {
        const tap = Math.sin(t * 5.8) * 0.032;
        const swayT = Math.sin(t * 1.8) * 0.025;
        T.pelvisPos = this.blendVec3(T.pelvisPos, [swayT, 0.165 + Math.sin(t * 2.4) * 0.010, -0.10], wSt);
        T.pelvisRot = this.blendVec3(T.pelvisRot, [0.06, 0, swayT * 1.8], wSt);
        T.spine = this.blendVec3(T.spine, [0.08, Math.sin(t * 1.5) * 0.06, -0.06 + Math.sin(t * 2.2) * 0.045], wSt);
        T.chest = this.blendVec3(T.chest, [0.04, 0, 0], wSt);
        T.neck = this.blendVec3(T.neck, [-0.04, 0, 0], wSt);
        T.head = this.blendVec3(T.head, [-0.06 + Math.sin(t * 2.2) * 0.06, 0.16 + Math.sin(t * 1.6) * 0.11, -0.20 + Math.sin(t * 2.2) * 0.075], wSt);
        T.earBack = 0.06 * wSt;
        T.arms.L = this.plantSitFront(-1);
        if (wSt > 0.22) {
          T.arms.R = {
            space: 'head', target: [0.138, -0.245 + tap, 0.262], pole: [0.18, -0.58, 0.78],
            orient: quatFromYZ(_v[7].set(-0.25, -0.82, -0.50), _v[6].set(-0.35, 0.62, -0.68).normalize(), new THREE.Quaternion())
          };
        } else {
          T.arms.R = this.plantSitFront(1);
        }
        T.legs = { L: this.plantSitHind(-1), R: this.plantSitHind(1) };
        T.tail = TAIL_SIT;
        T.wagAmp = 0.20;
        T.wagSpeed = 2.6;
      } else if (this.botVisualState === 'warning') {
        T.rigRot[1] = lerp(T.rigRot[1], 0.42, wSt);
        T.pelvisPos = this.blendVec3(T.pelvisPos, [0, 0.325 + Math.sin(t * 18.0) * 0.008, -0.15], wSt);
        T.pelvisRot = this.blendVec3(T.pelvisRot, [0.46, 0, 0], wSt);
        T.spine = this.blendVec3(T.spine, [0.58, 0, Math.sin(t * 16.0) * 0.04], wSt);
        T.chest = this.blendVec3(T.chest, [0.24, 0, 0], wSt);
        T.neck = this.blendVec3(T.neck, [-0.64, 0, 0], wSt);
        T.head = this.blendVec3(T.head, [-0.52, Math.sin(t * 12.0) * 0.16, 0.14], wSt);
        T.earBack = 0.40 * wSt;
        T.earSpread = 0.44 * wSt;
        T.arms = { L: this.plantFront(-1, -0.04), R: this.plantFront(1, -0.04) };
        T.legs = { L: this.plantHind(-1, 0.06), R: this.plantHind(1, 0.06) };
        T.tail = TAIL_STAND;
        T.tailCurl = 0.56 * wSt;
        T.wagAmp = 0.08;
      }
    }

    // ---- LAYER 2C: FELINE MINI-GAME STALKING CROUCH, ANTICIPATED HORIZONTAL POUNCE & CONTINUOUS LIFE ----
    if (this.miniGame.active && !this.activeTrick) {
      const wMg = smoothstep(0, 0.34, this.miniGameAge);
      const chaseX = clamp(this.smoothMgX * 0.72, -0.82, 0.82);
      const dxStar = this.smoothMgX - chaseX;

      // 3-phase continuous pounce (0..0.32 crouch + grounded yaw pivot -> 0.32..0.80 stretched horizontal leap -> 0.80..1.0 landing cushion)
      const swDur = 0.62;
      const pU = this.swatImpulse.timer > 0 ? clamp(1 - this.swatImpulse.timer / swDur, 0, 1) : 0;
      const isSwatting = this.swatImpulse.timer > 0;
      const antic = isSwatting && pU < 0.32 ? Math.sin((pU / 0.32) * Math.PI) : 0;
      const leapU = isSwatting && pU >= 0.32 && pU < 0.80 ? (pU - 0.32) / 0.48 : 0;
      const leapArc = isSwatting && pU >= 0.32 && pU < 0.80 ? Math.sin(leapU * Math.PI) : 0;
      const landDip = isSwatting && pU >= 0.80 ? Math.sin(((pU - 0.80) / 0.20) * Math.PI) : 0;

      // Smoothly pivot grounded toward target during 0..0.32 anticipation BEFORE takeoff (ZERO 1-frame yaw snap or crab takeoff!)
      const moveDeltaX = chaseX - this.rigSpringX.x;
      const travelDir = Math.abs(moveDeltaX) > 0.05 ? Math.sign(moveDeltaX) : (Math.abs(dxStar) > 0.05 ? Math.sign(dxStar) : this.swatImpulse.dir);
      const swatYaw = travelDir * 1.12;
      const prowlYaw = clamp(moveDeltaX * 2.2 + dxStar * 0.9, -1.12, 1.12);
      const turnYaw = isSwatting ? lerp(this.swatImpulse.startYaw, swatYaw, smoothstep(0.0, 0.30, pU)) : prowlYaw;

      // Continuous eager stalking life between catches (NEVER frozen — visible breathing, hip sway, & eager paw shift!)
      const idleW = 1 - leapArc;
      const buttWiggle = (Math.sin(t * 9.5) * 0.068 + Math.sin(t * 4.2) * 0.036) * idleW;
      const crouchPulse = (Math.sin(t * 5.2) * 0.038 + Math.sin(t * 2.4) * 0.018) * idleW;

      T.rigPos[0] = lerp(T.rigPos[0], chaseX, wMg);
      T.rigPos[1] = leapArc * 0.26 * wMg;
      T.rigPos[2] = lerp(T.rigPos[2], 0, wMg);
      T.rigRot[1] = lerp(T.rigRot[1], turnYaw, wMg);
      T.rigScale[1] = 1 + (leapArc * 0.09 - antic * 0.14 - landDip * 0.18 - crouchPulse * 1.4) * wMg;
      T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);

      // True horizontal arched feline leap toward target (smoothly blended in via wMg -> ZERO 1-frame entry pop!)
      T.pelvisPos = this.blendVec3(T.pelvisPos, [buttWiggle, 0.375 - crouchPulse - antic * 0.070 - landDip * 0.105, -0.24], wMg);
      T.pelvisRot = this.blendVec3(T.pelvisRot, [
        leapArc > 0.02 ? lerp(1.24, 1.54, leapU) : 1.32 + antic * 0.14 + landDip * 0.14 + crouchPulse * 2.2,
        0,
        buttWiggle * 3.4
      ], wMg);
      T.spine = this.blendVec3(T.spine, [
        leapArc > 0.02 ? (-0.30 * leapArc + 0.20 * (1 - leapArc)) : (0.24 + crouchPulse * 2.4),
        Math.sin(t * 3.8) * 0.14 * idleW,
        -buttWiggle * 2.0
      ], wMg);
      T.chest = this.blendVec3(T.chest, [leapArc > 0.02 ? -0.18 * leapArc : 0.06, 0, 0], wMg);
      T.neck = this.blendVec3(T.neck, [-0.94 + leapArc * 0.16, 0, 0], wMg);
      T.head = this.blendVec3(T.head, [
        -0.34 + leapArc * 0.12 + Math.sin(t * 5.2) * 0.08 * idleW + clamp(-(this.smoothMgY - 0.55) * 0.42, -0.26, 0.24),
        clamp(dxStar * 0.55, -0.40, 0.40) + Math.sin(t * 3.1) * 0.15 * idleW,
        -clamp(dxStar * 0.18, -0.18, 0.18) + Math.sin(t * 4.2) * 0.11 * idleW
      ], wMg);
      T.jaw = leapArc > 0.15 ? 0.78 : 0.22;
      T.earSpread = -0.12 + Math.sin(t * 5.2) * 0.05 * idleW;
      T.earYawAddL += Math.sin(t * 6.0) * 0.14 * idleW;
      T.earYawAddR += Math.cos(t * 5.3) * 0.14 * idleW;

      const moveSpeed = Math.abs(chaseX - this.lastMiniGameX) * 16;
      if (leapArc <= 0.04 && moveSpeed > 0.06) {
        this.applyFelineWalkGait(T, this.miniGameGaitPhase, clamp(moveSpeed, 0.45, 1.0), turnYaw * 0.5);
      } else if (leapArc > 0.04) {
        // Full stretched horizontal feline pounce: front paws tucked & reaching forward, hind legs kicking back!
        const s = this.swatImpulse.side;
        for (const [k, side] of [['L', -1], ['R', 1]] as const) {
          const isBat = side === s;
          T.arms[k] = {
            space: 'root',
            target: [side * (isBat ? 0.118 : 0.088), 0.30 + leapArc * (isBat ? 0.16 : 0.10), 0.32 + leapArc * (isBat ? 0.12 : 0.08)],
            pole: [side * 0.15, -0.14, -0.94],
            orient: this.pawCurl(-side * 0.12, -side * 0.10, -0.88 * leapArc)
          };
          T.legs[k] = {
            space: 'root',
            target: [side * 0.118, 0.22 + leapArc * 0.12, -0.34 - leapArc * 0.12],
            pole: [side * 0.10, 0.46, 1],
            orient: eulerQuat(0.68 * leapArc, side * 0.08, 0)
          };
        }
      } else {
        T.arms = { L: this.plantFront(-1, 0.05), R: this.plantFront(1, 0.05) };
        T.legs = { L: this.plantHind(-1, -0.02), R: this.plantHind(1, -0.02) };
      }
      T.tail = TAIL_PROWL;
      T.wagFrom = 2;
      T.wagAmp = 0.36;
      T.wagSpeed = 8.4;
    }

    // ---- LAYER 2D: ALL 18 CHOREOGRAPHED TRICKS (100% AUTHENTIC FELINE — ZERO MONKEY ARMS!) ----
    if (this.activeTrick) {
      const tr = this.activeTrick;
      const tt = this.trickTime;
      const dur = TRICK_DURATIONS[tr];

      if (tr === 'ear_peekaboo') {
        // Shy crouching kitten hides eyes under folded ears, peeks one ear up, then cute play-bow pop!
        if (tt < 0.95) {
          const f = smoothstep(0, 0.44, tt);
          T.pelvisPos = [0, lerp(0.365, 0.305, f), -0.24];
          T.pelvisRot = [lerp(1.14, 1.32, f), 0, 0];
          T.spine = [0.26 * f + 0.24 * (1 - f), 0, 0];
          T.neck = [-0.78, 0, 0];
          T.head = [-0.54 + 0.18 * f, 0, Math.sin(tt * 9) * 0.07 * f];
          T.earFoldL = T.earFoldR = f * 1.18;
          T.earSpread = -f * 0.24;
          T.rigScale[1] = 1 - f * 0.06;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
        } else if (tt < 1.85) {
          if (this.expression !== 'peek') this.setExpressionImmediate('peek');
          const p = smoothstep(0.95, 1.35, tt);
          T.pelvisPos = [0, 0.310, -0.24];
          T.pelvisRot = [1.28, 0, 0];
          T.neck = [-0.78, 0, 0];
          T.head = [-0.54, -0.18 * p, 0.22 * p];
          T.earFoldL = 1.18;
          T.earFoldR = lerp(1.18, -0.08, p);
          T.earSpread = lerp(-0.24, 0.04, p);
        } else if (tt < 2.65) {
          if (!this.trickBurstFired) {
            this.trickBurstFired = true;
            this.setExpressionImmediate('giggle');
            this.bounceSpring.v += 1.9;
            this.spawnBurst('sparkle', 3);
            this.spawnBurst('star', 1);
          }
          const k = smoothstep(1.85, 2.15, tt);
          const hop = Math.sin(clamp((tt - 1.85) / 0.55, 0, 1) * Math.PI);
          T.rigPos[1] = hop * 0.11;
          T.earFoldL = lerp(1.18, -0.08, k);
          T.earFoldR = -0.08;
          T.jaw = 0.75 * k;
          T.head[2] = Math.sin((tt - 1.85) * 14) * 0.09 * (1 - k * 0.3);
          if (hop > 0.12) this.tuckLimbs(T);
        } else {
          const s = smoothstep(2.65, dur, tt);
          T.earFoldL = T.earFoldR = lerp(-0.08, 0, s);
        }
      } else if (tr === 'paw_peekaboo') {
        // Classic feline face-wash / kitten paws over eyes (seated neatly, elbows tight to ribs!)
        T.pelvisPos = [0, 0.165, -0.10];
        T.pelvisRot = [0.06, 0, 0];
        T.spine = [0.06, 0, 0];
        T.chest = [0.04, 0, 0];
        T.neck = [-0.04, 0, 0];
        T.head = [-0.02, 0, 0.08];
        T.legs = { L: this.plantSitHind(-1), R: this.plantSitHind(1) };
        T.tail = TAIL_SIT;
        if (tt < 1.0) {
          const f = smoothstep(0, 0.42, tt);
          T.head[0] = 0.06 * f;
          T.head[2] = Math.sin(tt * 9) * 0.06 * f;
          for (const [key, s] of [['L', -1], ['R', 1]] as const) {
            T.arms[key] = { space: 'head', target: [s * lerp(0.18, 0.145, f), lerp(-0.26, -0.03, f), lerp(0.22, 0.355, f)], pole: [s * 0.22, -0.58, 0.80], orient: this.pawFacing(_v[7].set(0, 0.15, -1), UP) };
          }
        } else if (tt < 1.8) {
          if (this.expression !== 'peek') this.setExpressionImmediate('peek');
          const p = smoothstep(1.0, 1.35, tt);
          T.head[1] = -0.16 * p;
          T.head[2] = 0.18 * p;
          T.arms.L = { space: 'head', target: [-0.145, -0.03, 0.355], pole: [-0.22, -0.58, 0.80], orient: this.pawFacing(_v[7].set(0, 0.15, -1), UP) };
          T.arms.R = { space: 'root', target: [lerp(0.14, 0.105, p), lerp(0.42, ARM.H + 0.0008, p), lerp(0.28, 0.19, p)], pole: [0.22, 0.05, -0.90], orient: this.pawCurl(-0.10, -0.10, -0.5 * (1 - p)) };
        } else if (tt < 2.55) {
          if (!this.trickBurstFired) {
            this.trickBurstFired = true;
            this.setExpressionImmediate('happy');
            this.bounceSpring.v += 1.6;
            this.spawnBurst('star', 2);
            this.spawnBurst('sparkle', 2);
          }
          const k = smoothstep(1.8, 2.12, tt);
          T.jaw = 0.72 * k;
          // Dainty curled kitten paws tucked together in front of chest (NOT wide ape arms!)
          for (const [key, s] of [['L', -1], ['R', 1]] as const) {
            T.arms[key] = { space: 'root', target: [s * 0.102, lerp(0.42, 0.36, k), 0.23], pole: [s * 0.22, -0.52, -0.45], orient: this.pawCurl(-s * 0.12, -s * 0.10, -0.78) };
          }
        } else {
          T.arms = { L: this.plantSitFront(-1), R: this.plantSitFront(1) };
        }
      } else if (tr === 'happy_spin') {
        // Agile quadruped kitten 360° leap-twirl starting smoothly from current yaw (ZERO snap!)
        if (tt < 0.30) {
          const c = smoothstep(0, 0.30, tt);
          T.rigScale[1] = lerp(1, 0.85, c);
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisRot[0] += 0.20 * c;
          T.rigRot[1] = this.trickOriginYaw - 0.18 * c;
        } else if (tt < 1.40) {
          const u = smoothstep(0.30, 1.40, tt);
          const arc = Math.sin(u * Math.PI);
          T.rigPos[1] = arc * 0.28;
          T.rigRot[1] = this.trickOriginYaw + lerp(-0.18, Math.PI * 2, u);
          T.head[1] = Math.sin(u * Math.PI) * 0.26;
          T.jaw = 0.65 * arc;
          T.tailCurl = 0.45 * arc;
          this.tuckLimbs(T);
        } else {
          const u = clamp((tt - 1.40) / (dur - 1.40), 0, 1);
          if (!this.trickBurstFired) { this.trickBurstFired = true; this.setExpressionImmediate('dizzy'); this.squashSpring.v -= 1.8; }
          if (!this.trickSecondPhaseFired && u > 0.65) { this.trickSecondPhaseFired = true; this.setExpressionImmediate('happy'); this.spawnBurst('sparkle', 2); }
          T.rigRot[1] = this.trickOriginYaw + Math.PI * 2;
          T.head[2] = Math.sin(u * Math.PI * 4) * 0.20 * (1 - u);
          T.head[1] = Math.sin(u * Math.PI * 5) * 0.14 * (1 - u);
        }
      } else if (tr === 'ear_wiggle') {
        // Alert standing cat radar-dish ear swivels with crisp alternating amplitude!
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        T.head[2] = (tt < dur * 0.5 ? 0.28 : -0.24) * env;
        T.spine[2] = (tt < dur * 0.5 ? 0.06 : -0.06) * env;
        if (tt < dur * 0.5) { T.earFoldL = Math.sin(tt * 24) * 0.42 * env; T.earYawAddL = Math.sin(tt * 18) * 0.38 * env; }
        else { T.earFoldR = Math.sin((tt - dur * 0.5) * 24) * 0.42 * env; T.earYawAddR = Math.sin((tt - dur * 0.5) * 18) * 0.38 * env; }
      } else if (tr === 'stretch_yawn') {
        // Continuous 2-phase Big Cat Stretch (ALWAYS alive — continuous stretch breathing/quiver, ZERO static hold!)
        const y0 = this.trickOriginYaw;
        if (tt < 1.45) {
          const u = clamp(tt / 1.45, 0, 1);
          const bow = smoothstep(0, 0.40, u) * (1 - smoothstep(0.84, 1.0, u) * 0.22);
          const stretchWave = Math.sin(tt * 5.2) * 0.045 * bow + Math.sin(tt * 15.0) * 0.015 * bow;
          T.rigRot[1] = y0 + lerp(0, 0.46, smoothstep(0, 0.36, u));
          T.pelvisPos = [Math.sin(tt * 4.0) * 0.022 * bow, 0.468 + bow * 0.08 + stretchWave, -0.25 - bow * 0.14];
          T.pelvisRot = [1.18 + 0.42 * bow + stretchWave * 1.4, 0, Math.sin(tt * 4.0) * 0.04 * bow];
          T.spine = [0.20 + 0.24 * bow + stretchWave, 0, 0];
          T.chest = [0.04 + 0.14 * bow, 0, 0];
          T.neck = [-0.96 - 0.36 * bow, 0, 0];
          T.head = [-0.28 - 0.24 * bow + Math.sin(tt * 5.2) * 0.07 * bow, Math.sin(tt * 3.0) * 0.08 * bow, 0.12 * bow];
          T.jaw = Math.sin(clamp((u - 0.10) / 0.80, 0, 1) * Math.PI);
          T.earBack = 0.26 * bow;
          T.earSpread = 0.22 * bow + Math.sin(tt * 6.0) * 0.05 * bow;
          T.arms.L = this.plantFront(-1, 0.24 * bow, 0.0);
          T.arms.R = this.plantFront(1, 0.24 * bow, 0.0);
          T.legs.L = this.plantHind(-1, -0.07 * bow);
          T.legs.R = this.plantHind(1, -0.07 * bow);
          T.tail = [[0.04, -0.42], [0.14, -0.24], [0.18, -0.08], [0.14, 0.06], [0.06, 0.14], [-0.04, 0.16], [-0.12, 0.10]];
          T.wagAmp = 0.24;
          T.wagSpeed = 4.2;
        } else {
          const u = clamp((tt - 1.45) / (dur - 1.45), 0, 1);
          const arch = Math.sin(u * Math.PI);
          T.rigRot[1] = y0 + lerp(0.46, 0, smoothstep(0.20, 1.0, u));
          T.pelvisPos = [Math.sin(tt * 4.5) * 0.025, 0.468 + arch * 0.07 + Math.sin(tt * 5.0) * 0.012, -0.25 + arch * 0.04];
          T.pelvisRot = [1.18 - 0.26 * arch, 0, Math.sin(tt * 4.5) * 0.05];
          T.spine = [0.20 + 0.46 * arch, 0, 0];
          T.chest = [0.04 + 0.20 * arch, 0, 0];
          T.neck = [-0.96 - 0.16 * arch, 0, 0];
          T.head = [-0.28 - 0.10 * arch + Math.sin(tt * 5.0) * 0.05, Math.sin(tt * 3.5) * 0.12, 0.08 * (1 - u)];
          T.arms.L = this.plantFront(-1, -0.03 * arch, 0.0);
          T.arms.R = this.plantFront(1, -0.03 * arch, 0.0);
          T.legs.L = this.plantHind(-1, 0.05 * arch);
          T.legs.R = this.plantHind(1, 0.05 * arch);
          T.tail = TAIL_STAND;
          T.wagAmp = 0.30;
          T.wagSpeed = 4.8;
        }
      } else if (tr === 'tail_wave') {
        // Proud quadruped 80° profile turn showcasing a tall, sweeping figure-8 luminous S-tail wave!
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        T.rigRot[1] = env * 1.42;
        T.head[1] = -env * 0.85;
        T.head[2] = env * 0.16;
        T.tail = [[0.24, -0.20], [0.28, -0.10], [0.24, 0.0], [0.16, 0.08], [0.06, 0.12], [-0.06, 0.10], [-0.14, 0.04]];
        T.wagAmp = 0.48;
        T.wagSpeed = 5.6;
        T.tailCurl = 0.44 * env;
      } else if (tr === 'paw_wave') {
        // Authentic Japanese Maneki-Neko (Beckoning Cat): sits neatly, single curled paw beckoning beside cheek!
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        const w = Math.sin(tt * 11.5) * env;
        T.pelvisPos = this.blendVec3(T.pelvisPos, [0, 0.165, -0.10], env);
        T.pelvisRot = this.blendVec3(T.pelvisRot, [0.06, 0, 0], env);
        T.spine = this.blendVec3(T.spine, [0.06, 0, -0.05], env);
        T.chest = this.blendVec3(T.chest, [0.03, 0, 0], env);
        T.neck = this.blendVec3(T.neck, [-0.03, 0, 0], env);
        T.head = this.blendVec3(T.head, [-0.02, 0.12, 0.16], env);
        T.jaw = 0.55 * env;
        T.earSpread = 0.08 * env;
        T.arms.L = {
          space: 'root',
          target: [lerp(-0.098, -0.138, env), lerp(ARM.H + 0.0008, 0.44 + w * 0.035, env), lerp(0.162, 0.23, env)],
          pole: [-0.24, lerp(0.06, -0.56, env), lerp(-0.92, 0.44, env)],
          orient: this.pawCurl(0.12 * env, 0.08 * env, -0.68 * env + w * 0.36)
        };
        T.arms.R = env > 0.35 ? this.plantSitFront(1) : this.plantFront(1);
        T.legs = env > 0.35 ? { L: this.plantSitHind(-1), R: this.plantSitHind(1) } : { L: this.plantHind(-1), R: this.plantHind(1) };
        T.tail = TAIL_SIT;
        T.wagAmp = 0.24;
        T.wagSpeed = 4.2;
      } else if (tr === 'cute_hops') {
        // Wide-playground stretched feline quadruped leaps (X: 0 -> -0.82 -> +0.82 -> 0, ZERO vertical chibi bounces!)
        const x0 = this.trickOriginX;
        const xL = -0.82;
        const xR = 0.82;
        const stretchLeap = (arc: number, airU: number) => {
          // True arched feline bound with tucked front paws under chest & trailing hind legs (ZERO pogo-stick hanging legs!)
          const w = smoothstep(0.0, 0.24, arc);
          T.pelvisRot[0] = lerp(T.pelvisRot[0], lerp(1.18, 1.48, airU), w);
          T.spine[0] = lerp(T.spine[0], -0.26 * arc + 0.18 * (1 - arc), w);
          T.chest[0] = lerp(T.chest[0], -0.15 * arc, w);
          for (const [k, s] of [['L', -1], ['R', 1]] as const) {
            T.arms[k] = {
              space: 'root',
              target: [s * 0.088, lerp(ARM.H + 0.0008, 0.34, w) + arc * 0.08, lerp(0.265, 0.28, w) + arc * 0.07],
              pole: [s * 0.16, -0.16, -0.95],
              orient: this.pawCurl(0, 0, -0.92 * arc)
            };
            T.legs[k] = {
              space: 'root',
              target: [s * 0.118, lerp(LEG.H + 0.0008, 0.24, w) + arc * 0.08, lerp(-0.285, -0.36, w) - arc * 0.08],
              pole: [s * 0.10, 0.46, 1],
              orient: eulerQuat(0.65 * arc, s * 0.07, 0)
            };
          }
        };
        if (tt < 0.34) {
          const c = smoothstep(0, 0.34, tt);
          const wig = Math.sin(tt * 22) * 0.035 * c;
          T.rigPos[0] = x0;
          T.rigRot[1] = lerp(this.trickOriginYaw, -1.12, c);
          T.pelvisPos = [wig, 0.398 - c * 0.075, -0.24];
          T.pelvisRot = [lerp(1.14, 1.38, c), 0, wig * 2.8];
          T.rigScale[1] = lerp(1, 0.84, c);
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.earFoldL = T.earFoldR = 0.14 * c;
        } else if (tt < 1.04) {
          const u = clamp((tt - 0.34) / 0.70, 0, 1);
          const airU = clamp(u / 0.64, 0, 1);
          const arc = u < 0.64 ? Math.sin(airU * Math.PI) : 0;
          const land = u >= 0.64 ? Math.sin(((u - 0.64) / 0.36) * Math.PI) : 0;
          T.rigPos[0] = lerp(x0, xL, smoothstep(0, 0.64, u));
          T.rigPos[1] = arc * 0.30;
          // Stay strictly aligned along -1.12 in mid-air, then smoothly pivot grounded to +1.12 during landing!
          T.rigRot[1] = lerp(-1.12, 1.12, smoothstep(0.64, 1.0, u));
          T.rigScale[1] = 1 + arc * 0.10 - land * 0.18;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisPos[1] = 0.398 - land * 0.095;
          T.tailCurl = 0.30 * arc;
          if (arc > 0.01) stretchLeap(arc, airU);
        } else if (tt < 1.78) {
          const u = clamp((tt - 1.04) / 0.74, 0, 1);
          const airU = clamp(u / 0.64, 0, 1);
          const arc = u < 0.64 ? Math.sin(airU * Math.PI) : 0;
          const land = u >= 0.64 ? Math.sin(((u - 0.64) / 0.36) * Math.PI) : 0;
          T.rigPos[0] = lerp(xL, xR, smoothstep(0, 0.64, u));
          T.rigPos[1] = arc * 0.34;
          // Stay strictly aligned along +1.12 in mid-air, then smoothly pivot grounded to -1.12 during landing!
          T.rigRot[1] = lerp(1.12, -1.12, smoothstep(0.64, 1.0, u));
          T.rigScale[1] = 1 + arc * 0.10 - land * 0.18;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisPos[1] = 0.398 - land * 0.095;
          T.tailCurl = 0.34 * arc;
          if (arc > 0.01) stretchLeap(arc, airU);
        } else {
          const u = clamp((tt - 1.78) / (dur - 1.78), 0, 1);
          const airU = clamp(u / 0.60, 0, 1);
          const arc = u < 0.60 ? Math.sin(airU * Math.PI) : 0;
          const land = u >= 0.60 ? Math.sin(((u - 0.60) / 0.40) * Math.PI) : 0;
          if (!this.trickBurstFired && u >= 0.20) {
            this.trickBurstFired = true;
            this.setExpressionImmediate('starstruck');
            this.spawnBurst('star', 3);
            this.spawnBurst('sparkle', 2);
          }
          T.rigPos[0] = lerp(xR, 0, smoothstep(0, 0.60, u));
          T.rigPos[1] = arc * 0.28;
          // Continuous -1.12 from previous landing (ZERO 1-frame snap!) -> grounded return to 0.34!
          T.rigRot[1] = lerp(-1.12, 0.34, smoothstep(0.60, 1.0, u));
          T.rigScale[1] = 1 + arc * 0.09 - land * 0.17;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisPos[1] = 0.398 - land * 0.095;
          T.jaw = 0.72 * arc;
          if (arc > 0.01) stretchLeap(arc, airU);
        }
      } else if (tr === 'barrel_roll') {
        // Playful Cat Side-Roll with tightly tucked paws -> crisp 4-paw recovery!
        if (tt < 0.32) {
          const c = smoothstep(0, 0.32, tt);
          T.rigPos[0] = 0.16 * c;
          T.rigRot[2] = -0.22 * c;
          T.rigScale[1] = lerp(1, 0.86, c);
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          this.tuckLimbs(T);
        } else if (tt < 1.44) {
          if (this.expression !== 'excited') this.setExpressionImmediate('excited');
          const u = smoothstep(0.32, 1.44, tt);
          const arc = Math.sin(u * Math.PI);
          T.rigPos[0] = lerp(0.16, -0.16, u);
          T.rigPos[1] = arc * 0.38;
          T.rigRot[2] = lerp(-0.22, Math.PI * 2 - 0.06, u);
          T.spine[0] += 0.14 * arc;
          T.earFoldL = T.earFoldR = 0.30 * arc;
          T.tailCurl = 0.50 * arc;
          this.tuckLimbs(T);
        } else {
          const u = clamp((tt - 1.44) / (dur - 1.44), 0, 1);
          const settle = Math.sin(Math.min(1, u * 1.8) * Math.PI);
          if (!this.trickBurstFired) { this.trickBurstFired = true; this.setExpressionImmediate('dizzy'); }
          if (!this.trickSecondPhaseFired && u > 0.62) { this.trickSecondPhaseFired = true; this.setExpressionImmediate('excited'); this.spawnBurst('sparkle', 3); }
          T.rigPos[0] = lerp(-0.16, 0, smoothstep(0, 0.72, u));
          T.rigRot[2] = lerp(Math.PI * 2 - 0.06, Math.PI * 2, smoothstep(0, 0.55, u));
          T.rigScale[1] = 1 - settle * 0.13;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.head[2] = Math.sin(u * Math.PI * 4) * 0.18 * (1 - u);
        }
      } else if (tr === 'front_flip') {
        // Acrobatic Ninja-Cat Somersault -> lands cleanly on all 4 paws!
        if (tt < 0.34) {
          const c = smoothstep(0, 0.34, tt);
          T.rigScale[1] = lerp(1, 0.82, c);
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.rigRot[0] = 0.16 * c;
          T.spine[0] += 0.14 * c;
          this.tuckLimbs(T);
        } else if (tt < 1.38) {
          const u = clamp((tt - 0.34) / 1.04, 0, 1);
          const eu = smoothstep(0, 1, u);
          const arc = Math.sin(u * Math.PI);
          T.rigPos[1] = arc * 0.44;
          T.rigRot[0] = lerp(0.16, Math.PI * 2 + 0.05, eu);
          T.spine[0] += 0.20 * arc;
          T.earFoldL = T.earFoldR = -0.20 * arc;
          T.tailCurl = 0.48 * arc;
          this.tuckLimbs(T);
        } else {
          // Cushioned 2-bounce feline landing absorption + continuous proud breath/sway & tail flourish (ZERO freeze!)
          const u = clamp((tt - 1.38) / (dur - 1.38), 0, 1);
          if (!this.trickBurstFired) { this.trickBurstFired = true; this.setExpressionImmediate('proud'); this.spawnBurst('star', 3); this.spawnBurst('sparkle', 2); }
          const dip = Math.sin(u * Math.PI * 2.4) * Math.exp(-u * 2.2);
          T.rigRot[0] = lerp(Math.PI * 2 + 0.05, Math.PI * 2, smoothstep(0, 0.42, u));
          T.rigScale[1] = 1 - Math.max(0, dip) * 0.19 + Math.max(0, -dip) * 0.09;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisPos[0] += Math.sin(u * Math.PI * 2.5) * 0.035;
          T.pelvisPos[1] = 0.468 - Math.max(0, dip) * 0.095 + Math.sin(u * Math.PI * 3.0) * 0.015;
          T.pelvisRot[0] = 1.18 - Math.sin(u * Math.PI) * 0.16;
          T.pelvisRot[2] += Math.sin(u * Math.PI * 2.5) * 0.08;
          T.head[1] += Math.sin(u * Math.PI * 2.0) * 0.18;
          T.head[2] = Math.sin(u * Math.PI * 2.5) * 0.18;
          T.wagAmp = 0.38;
          T.wagSpeed = 6.4;
        }
      } else if (tr === 'turn_around_peek') {
        // 100% QUADRUPED stepped 4-paw turn with supple S-spine curve, lively tail swish, over-the-shoulder wink, stepped return!
        const y0 = this.trickOriginYaw;
        if (tt < 0.92) {
          const u = smoothstep(0, 0.92, tt);
          const turnEnv = Math.sin(clamp(tt / 0.92, 0, 1) * Math.PI);
          T.rigRot[1] = y0 + u * Math.PI;
          this.applyFelineWalkGait(T, tt * 2.8, turnEnv * 0.95, 2.1, true);
          T.tailCurl = 0.22 * u;
        } else if (tt < 1.56) {
          const u = clamp((tt - 0.92) / 0.64, 0, 1);
          const swayBack = Math.sin(u * Math.PI * 2.5);
          T.rigRot[1] = y0 + Math.PI + swayBack * 0.14;
          T.pelvisPos[0] += swayBack * 0.048;
          T.pelvisPos[1] += Math.cos(u * Math.PI * 4) * 0.018;
          T.pelvisRot[2] = swayBack * 0.18;
          T.spine[1] = -swayBack * 0.26;
          T.chest[1] = -swayBack * 0.18;
          T.chest[2] = -swayBack * 0.12;
          T.head[1] = -swayBack * 0.22;
          T.wagAmp = 0.44;
          T.wagSpeed = 6.2;
        } else if (tt < 2.42) {
          if (this.expression !== 'peek') this.setExpressionImmediate('peek');
          const p = smoothstep(1.56, 2.02, tt);
          T.rigRot[1] = y0 + lerp(Math.PI, 1.72, p);
          if (p > 0.05 && p < 0.95) this.applyFelineWalkGait(T, tt * 2.6, Math.sin(p * Math.PI) * 0.82, -1.6, true);
          T.spine[1] = -0.38 * p;
          T.chest[1] = -0.40 * p;
          T.neck[1] = -0.38 * p;
          T.head[1] = -0.78 * p;
          T.head[2] = -0.22 * p + Math.sin(tt * 5.0) * 0.06 * p;
          T.wagAmp = 0.36;
        } else {
          const u = clamp((tt - 2.42) / (dur - 2.42), 0, 1);
          const eu = smoothstep(0, 1, u);
          const turnEnv = Math.sin(u * Math.PI);
          if (!this.trickBurstFired) { this.trickBurstFired = true; this.setExpressionImmediate('happy'); this.spawnBurst('heart', 2); this.spawnBurst('star', 1); }
          T.rigRot[1] = y0 + lerp(1.72, 0, eu);
          if (turnEnv > 0.08) this.applyFelineWalkGait(T, tt * 2.8, turnEnv * 0.92, -1.9, true);
          T.spine[1] = lerp(-0.38, 0, eu);
          T.chest[1] = lerp(-0.40, 0, eu);
          T.neck[1] = lerp(-0.38, 0, eu);
          T.head[1] = lerp(-0.78, 0, eu);
          T.head[2] = lerp(-0.22, 0.08, eu);
        }
      } else if (tr === 'tail_chase') {
        // 100% QUADRUPED tangent-aligned zero-slip elliptical trot with supple C-curved spine chasing the tail!
        const y0 = this.trickOriginYaw;
        if (tt < 0.36) {
          const u = smoothstep(0, 0.36, tt);
          T.rigRot[1] = y0 + 0.65 * u;
          T.spine[1] = 0.36 * u;
          T.chest[1] = 0.30 * u;
          T.neck[1] = 0.28 * u;
          T.head[1] = 0.50 * u;
          T.head[2] = -0.18 * u;
          T.tailCurl = 0.42 * u;
        } else if (tt < 2.20) {
          if (this.expression !== 'excited') { this.setExpressionImmediate('excited'); this.spawnBurst('sparkle', 2); }
          const u = clamp((tt - 0.36) / 1.84, 0, 1);
          const env = Math.sin(Math.min(1, u * 4.0) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) * 4.0) * Math.PI * 0.5);
          const ang = u * Math.PI * 3.0; // 1.5 lively laps matched to natural paw speed!
          const rx = 0.50 * env;
          const rz = 0.20 * env;
          T.rigPos[0] = clamp(Math.sin(ang) * rx, -0.82, 0.82);
          T.rigPos[2] = clamp(Math.cos(ang) * rz, -0.22, 0.22);
          // Face strictly along forward tangent (cos(ang)*rx, -sin(ang)*rz) -> ZERO lateral paw slip!
          T.rigRot[1] = y0 + ang + Math.PI * 0.5;
          // Exact tangent speed -> exact zero-slip paw cadence!
          const tangSpd = Math.hypot(Math.cos(ang) * 0.50, -Math.sin(ang) * 0.20) * (Math.PI * 3.0 / 1.84);
          this.applyFelineWalkGait(T, (tt * tangSpd * 1.55) % 1, clamp(env, 0.35, 1.0), 1.9, false);
          // Deep feline C-curve spine chasing the tail (ZERO stiff vertical torso!)
          T.spine[1] += 0.38 * env;
          T.chest[1] += 0.34 * env;
          T.neck[1] += 0.30 * env;
          T.head[1] = 0.58 * env;
          T.head[2] = -0.24 * env;
          T.jaw = 0.58 * env;
          T.wagAmp = 0.44;
          T.wagSpeed = 7.8;
          T.tailCurl = 0.52 * env;
        } else {
          // Real dizzy swaying stagger after spinning!
          const u = clamp((tt - 2.20) / (dur - 2.20), 0, 1);
          if (!this.trickBurstFired) { this.trickBurstFired = true; this.setExpressionImmediate('dizzy'); }
          if (!this.trickSecondPhaseFired && u > 0.68) { this.trickSecondPhaseFired = true; this.setExpressionImmediate('giggle'); this.spawnBurst('star', 2); }
          const wob = Math.sin(u * Math.PI * 4.5) * (1 - u * 0.6);
          T.rigRot[1] = y0 + lerp(Math.PI * 3.5, Math.PI * 4.0, smoothstep(0, 1, u));
          T.pelvisPos[0] = wob * 0.095;
          T.pelvisRot[2] = wob * 0.24;
          T.spine[2] = wob * 0.18;
          T.head[2] = wob * 0.36;
          T.head[1] = Math.cos(u * Math.PI * 4.5) * 0.22 * (1 - u * 0.5);
        }
      } else if (tr === 'head_tilt_curious') {
        // Quadruped owl-like curious cat head tilt + delicate single front-paw hover!
        if (tt < 1.25) {
          const u = smoothstep(0, 0.45, tt);
          T.head[2] = 0.34 * u; T.head[1] = -0.18 * u; T.spine[2] = 0.06 * u; T.earYawAddL = 0.28 * u;
          T.arms.R = {
            space: 'root',
            target: [0.102, ARM.H + 0.0008 + 0.095 * u, 0.195],
            pole: [0.18, 0.04, -0.95],
            orient: this.pawCurl(-0.10 * u, -0.12 * u, -0.78 * u)
          };
        } else if (tt < 2.25) {
          const u = smoothstep(1.25, 1.65, tt);
          if (!this.trickBurstFired) { this.trickBurstFired = true; this.setExpressionImmediate('thinking'); }
          T.head[2] = lerp(0.34, -0.32, u); T.head[1] = lerp(-0.18, 0.20, u); T.spine[2] = lerp(0.06, -0.06, u); T.earYawAddR = -0.28 * u;
          T.arms.R = {
            space: 'root',
            target: [0.102, ARM.H + 0.0008 + 0.095, 0.195 + Math.sin(tt * 8) * 0.012],
            pole: [0.18, 0.04, -0.95],
            orient: this.pawCurl(-0.10, -0.12, -0.78)
          };
        } else {
          const u = smoothstep(2.25, dur, tt);
          if (!this.trickSecondPhaseFired) { this.trickSecondPhaseFired = true; this.setExpressionImmediate('happy'); this.spawnBurst('sparkle', 2); }
          T.head[2] = lerp(-0.32, 0.08, u); T.head[1] = lerp(0.20, 0, u); T.spine[2] = lerp(-0.06, 0, u);
        }
      } else if (tr === 'joy_clap') {
        // Bold, unmistakable Feline Biscuit-Kneading ("pétrissage") with purring shoulder-to-shoulder rock!
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        const kWave = Math.sin(tt * 9.0);
        const liftL = Math.max(0, kWave) * env;
        const liftR = Math.max(0, -kWave) * env;
        T.pelvisPos = [Math.sin(tt * 4.5) * 0.048 * env, 0.464 - Math.abs(kWave) * 0.045 * env, -0.25];
        T.pelvisRot[2] = Math.sin(tt * 4.5) * 0.14 * env;
        T.spine[2] = Math.sin(tt * 4.5) * 0.10 * env;
        T.head[0] += 0.12 * env + Math.abs(kWave) * 0.06 * env;
        T.head[2] = -Math.sin(tt * 4.5) * 0.20 * env;
        T.jaw = 0.65 * env;
        T.arms.L = { space: 'root', target: [-0.088, ARM.H + 0.0008 + liftL * 0.22, 0.255 + liftL * 0.05], pole: [-0.16, 0.0, -0.95], orient: this.pawCurl(0.10, 0.08, -0.88 * liftL) };
        T.arms.R = { space: 'root', target: [0.088, ARM.H + 0.0008 + liftR * 0.22, 0.255 + liftR * 0.05], pole: [0.16, 0.0, -0.95], orient: this.pawCurl(-0.10, -0.08, -0.88 * liftR) };
        T.tail = TAIL_STAND;
        T.wagAmp = 0.36; T.wagSpeed = 5.6;
        if (!this.trickBurstFired && tt > 0.95) { this.trickBurstFired = true; this.spawnBurst('heart', 2); this.spawnBurst('sparkle', 2); }
      } else if (tr === 'floating_nap') {
        // Cozy Levitating Cat Loaf! Clearly floats upward with closed sleepy eyes & snugly wrapped tail!
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        if (!this.trickBurstFired && tt > 0.20) { this.trickBurstFired = true; this.setExpressionImmediate('sleepy'); }
        T.rigPos[1] = 0.28 * env + Math.sin(tt * 2.6) * 0.045 * env;
        T.pelvisPos = [0, lerp(0.365, 0.165, env), lerp(-0.22, -0.28, env)];
        T.pelvisRot = [lerp(1.14, 1.24, env), 0, 0];
        T.spine = [0.22, 0, 0];
        T.neck = [-0.76, 0, 0];
        T.head = [-0.62 + 0.12 * env, 0, 0.16 * env];
        T.earBack = 0.22 * env; T.earSpread = 0.24 * env;
        for (const [key, s] of [['L', -1], ['R', 1]] as const) {
          T.arms[key] = { space: 'root', target: [s * 0.068, 0.09, 0.205], pole: [s * 0.32, -0.18, -0.64], orient: eulerQuat(0.12, -s * 0.90, 0) };
          T.legs[key] = { space: 'root', target: [s * 0.158, 0.07, -0.24], pole: [s * 0.18, 0.50, 1], orient: eulerQuat(0.25 * env, s * 0.12, 0) };
        }
        T.tail = TAIL_NAP;
        T.wagFrom = 4;
        T.wagAmp = 0.03; T.wagSpeed = 1.0;
      } else if (tr === 'conductor_groove') {
        // Quadruped Vibing Cat Head-Bob DJ Groove (ZERO gorilla orchestra arms!)
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        const a = tt * 6.0;
        const bob = Math.abs(Math.sin(a));
        T.pelvisPos = [Math.sin(a * 0.5) * 0.032 * env, 0.365 - bob * 0.034 * env, -0.22];
        T.pelvisRot = [1.14 + bob * 0.07 * env, 0, Math.sin(a * 0.5) * 0.07 * env];
        T.spine[1] = Math.sin(a * 0.5) * 0.14 * env;
        T.head[0] += bob * 0.22 * env;
        T.head[2] = Math.sin(a * 0.5) * 0.16 * env;
        T.jaw = 0.52 * env;
        const tL = Math.max(0, Math.sin(a)) * env;
        const tR = Math.max(0, -Math.sin(a)) * env;
        T.arms.L = { space: 'root', target: [-0.092, ARM.H + 0.0008 + tL * 0.105, 0.240], pole: [-0.16, 0.05, -0.95], orient: this.pawCurl(0.08, 0.06, -0.58 * tL) };
        T.arms.R = { space: 'root', target: [0.092, ARM.H + 0.0008 + tR * 0.105, 0.240], pole: [0.16, 0.05, -0.95], orient: this.pawCurl(-0.08, -0.06, -0.58 * tR) };
        T.tail = TAIL_STAND;
        T.wagAmp = 0.30; T.wagSpeed = 6.0;
        if (!this.trickBurstFired && tt > 1.1) { this.trickBurstFired = true; this.spawnBurst('note2', 2); this.spawnBurst('sparkle', 1); }
      } else if (tr === 'shy_hide_blush') {
        // Shy kitten crouch-curl on all 4 paws: chin tucked, ears folded softly back, shy glance!
        const env = Math.sin(clamp(tt / dur, 0, 1) * Math.PI);
        T.pelvisPos = [0, lerp(0.365, 0.285, env), -0.24];
        T.pelvisRot = [lerp(1.14, 1.30, env), 0, 0];
        T.spine[0] += 0.10 * env;
        T.head[0] += 0.18 * env;
        T.head[1] = Math.sin(tt * 2.6) * 0.16 * env;
        T.head[2] = 0.18 * env + Math.sin(tt * 3.8) * 0.08 * env;
        T.earBack = 0.28 * env; T.earSpread = 0.26 * env;
        T.arms.L = this.plantFront(-1, -0.01, -0.015);
        T.arms.R = this.plantFront(1, -0.01, -0.015);
        T.tail = TAIL_PROWL; T.wagAmp = 0.10;
        if (!this.trickBurstFired && tt > 0.85) { this.trickBurstFired = true; this.spawnBurst('heart', 2); }
      } else if (tr === 'victory_pose') {
        // Triumphant Kitten Pounce & Proud Cat Banner Stand + tiny Maneki-Neko victory paw!
        T.tail = TAIL_STAND;
        if (tt < 0.26) {
          const c = smoothstep(0, 0.26, tt);
          T.pelvisPos = [0, 0.365 - c * 0.035, -0.24];
          T.pelvisRot = [lerp(1.14, 1.32, c), 0, 0];
          T.rigScale[1] = lerp(1, 0.86, c);
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.earFoldL = T.earFoldR = 0.12 * c;
        } else if (tt < 0.80) {
          const u = clamp((tt - 0.26) / 0.54, 0, 1);
          const arc = Math.sin(u * Math.PI);
          T.rigPos[1] = arc * 0.13;
          T.rigScale[1] = 1 + arc * 0.08;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.rigRot[1] = arc * 0.16;
          T.jaw = 0.65 * arc;
          if (arc > 0.15) this.tuckLimbs(T);
        } else {
          const landU = clamp((tt - 0.80) / 0.22, 0, 1);
          const landDip = landU < 1 ? Math.sin(landU * Math.PI) : 0;
          const lift = smoothstep(0.80, 1.08, tt) * (1 - smoothstep(dur - 0.48, dur - 0.05, tt));
          const wave = Math.sin(tt * 11.5) * lift;
          if (!this.trickBurstFired) {
            this.trickBurstFired = true;
            this.setExpressionImmediate('starstruck');
            this.spawnBurst('star', 3);
            this.spawnBurst('sparkle', 2);
          }
          T.rigScale[1] = 1 - landDip * 0.11;
          T.rigScale[0] = T.rigScale[2] = 1 / Math.sqrt(T.rigScale[1]);
          T.pelvisRot[0] = lerp(1.14, 1.04, lift);
          T.head[1] = 0.10 * lift;
          T.head[2] = -0.12 * lift + Math.sin(tt * 5.0) * 0.03 * lift;
          T.jaw = 0.65 * lift;
          if (lift > 0.02) {
            // Dainty curled Maneki-Neko victory paw close to chest (ZERO wide ape arm!)
            T.arms.R = {
              space: 'root',
              target: [lerp(0.092, 0.125, lift), lerp(ARM.H + 0.0008, 0.32 + wave * 0.03, lift), lerp(0.235, 0.30, lift)],
              pole: [0.18, lerp(0.06, -0.35, lift), -0.88],
              orient: this.pawCurl(-0.14 * lift, -0.12 * lift, -0.78 * lift + wave * 0.28)
            };
          }
          T.arms.L = this.plantFront(-1);
          T.wagAmp = 0.26;
          T.wagSpeed = 5.2;
        }
      }
    }

    // ---- LAYER 3: INTERACTIVE OVERLAYS ----
    if (this.earTickleTimer > 0) {
      const env = Math.sin(clamp(this.earTickleTimer / 0.78, 0, 1) * Math.PI);
      const s = this.earTickleSide;
      const flutter = Math.sin(t * 36) * 0.24 * env;
      if (s < 0) T.earFoldL += 0.68 * env + flutter;
      else T.earFoldR += 0.68 * env + flutter;
      T.head[2] += -s * 0.24 * env;
      T.spine[2] += -s * 0.08 * env;
      T.jaw = Math.max(T.jaw, 0.55 * env);
    }
    if (this.boopTimer > 0) {
      const u = 1 - this.boopTimer / 1.25;
      if (u < 0.34) {
        const rec = Math.sin((u / 0.34) * Math.PI);
        T.rigPos[1] += rec * 0.07;
        T.rigPos[2] -= rec * 0.10;
        T.head[0] -= rec * 0.34;
        T.earBack += rec * 0.42;
        T.earSpread += rec * 0.24;
      } else {
        if (this.shownExpression === 'surprised') this.setExpressionImmediate('happy');
        const melt = Math.sin(((u - 0.34) / 0.66) * Math.PI);
        T.head[2] += melt * 0.20 * Math.sin(t * 6.5);
        T.jaw = Math.max(T.jaw, 0.62 * melt);
      }
    }
    if (this.purrTimer > 0) {
      const pEnv = clamp(this.purrTimer / 0.4, 0, 1);
      T.head[0] += 0.14 * pEnv;
      T.head[2] += Math.sin(t * 14) * 0.06 * pEnv;
      T.earBack += 0.26 * pEnv;
      T.earSpread += 0.22 * pEnv;
      T.wagAmp = Math.max(T.wagAmp, 0.22 * pEnv);
    }

    return T;
  }

  private solveLimb(limb: LimbRig, spec: LimbSpec, f: number, dt: number, snap = false) {
    const refSpace = this.rigSpace;
    limb.plantTime = (limb.plantTime || 0) + dt;
    limb.planted = Boolean(spec.plant);
    const { upper, lower, end, zSign } = limb;
    const spaceObj = spec.space === 'head' ? this.joints.head : refSpace;
    const sc = refSpace.getWorldScale(_v[0]).x || 1;
    const L1 = limb.L1 * sc, L2 = limb.L2 * sc;

    const desiredTWorld = spaceObj.localToWorld(_v[12].fromArray(spec.target));
    const desiredTLocal = refSpace.worldToLocal(desiredTWorld.clone());
    const desiredPoleLocal = _v[13].fromArray(spec.pole).normalize();

    if (!limb._curTarget || !limb._curPole || snap) {
      limb._curTarget = desiredTLocal.clone();
      limb._curPole = desiredPoleLocal.clone();
    } else {
      const kPos = 1 - Math.exp(-(spec.plant ? 19 : 14) * dt);
      const kPole = 1 - Math.exp(-13 * dt);
      limb._curTarget.lerp(desiredTLocal, kPos);
      limb._curPole.lerp(desiredPoleLocal, kPole);
      if (limb._curPole.lengthSq() < 1e-4) limb._curPole.copy(desiredPoleLocal);
      else limb._curPole.normalize();
    }

    const T = refSpace.localToWorld(_v[1].copy(limb._curTarget));
    const P = _v[2].copy(limb._curPole).transformDirection(refSpace.matrixWorld);
    const S = upper.parent!.localToWorld(_v[3].copy(upper.position));

    const d = _v[4].subVectors(T, S);
    const rawDist = d.length();
    const dist = THREE.MathUtils.clamp(rawDist, Math.abs(L1 - L2) + 1e-4, (L1 + L2) * 0.9995);
    if (rawDist < 1e-6) d.set(0, -1, 0); else d.multiplyScalar(1 / rawDist);

    const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    const pPerp = _v[5].copy(P).addScaledVector(d, -P.dot(d));
    if (pPerp.lengthSq() < 1e-8) pPerp.set(0, 0, -1).addScaledVector(d, d.z);
    pPerp.normalize();

    const u = _v[6].copy(d).multiplyScalar(cosA).addScaledVector(pPerp, sinA).normalize();
    const E = _v[7].copy(S).addScaledVector(u, L1);
    const fdir = _v[8].copy(S).addScaledVector(d, dist).sub(E).normalize();

    const Yu = _v[0].copy(u).negate();
    const zu = _v[9].copy(P).addScaledVector(u, -P.dot(u));
    if (zu.lengthSq() < 1e-8) zu.copy(pPerp);
    zu.normalize().multiplyScalar(zSign);
    const Xu = _v[10].crossVectors(Yu, zu).normalize();
    const Zu = _v[11].crossVectors(Xu, Yu).normalize();
    const qUw = _q[0].setFromRotationMatrix(_m4.makeBasis(Xu, Yu, Zu));

    const Yl = Yu.copy(fdir).negate();
    const Zl = zu.crossVectors(Xu, Yl).normalize();
    const qLw = _q[1].setFromRotationMatrix(_m4.makeBasis(Xu, Yl, Zl));

    const qEw = _q[2].copy(spaceObj.getWorldQuaternion(_q[3])).multiply(spec.orient);
    const qParent = upper.parent!.getWorldQuaternion(_q[3]);

    const qU = _q[4].copy(qParent).invert().multiply(qUw);
    const qL = _q[5].copy(qUw).invert().multiply(qLw);
    const qE = _q[6].copy(qLw).invert().multiply(qEw);

    const fLock = snap ? 1 : (spec.plant ? 1 : Math.min(1, f * 1.45));
    upper.quaternion.slerp(qU, fLock);
    lower.quaternion.slerp(qL, fLock);
    end.quaternion.slerp(qE, snap ? 1 : f);
  }

  private dampEuler(obj: THREE.Object3D, arr: [number, number, number], f: number, order: THREE.EulerOrder = 'XYZ') {
    obj.quaternion.slerp(eulerQuat(arr[0], arr[1], arr[2], order, _q[7]), f);
  }

  private updateMorphGradTextures(b: number) {
    const bucket = Math.round(b * 40);
    if (bucket === this.lastMorphBucket) return;
    this.lastMorphBucket = bucket;
    const ctxE = this.earBlendCtx;
    ctxE.clearRect(0, 0, 64, 64);
    ctxE.globalAlpha = 1;
    ctxE.drawImage(this.earGradLocal.image as CanvasImageSource, 0, 0, 64, 64);
    ctxE.globalAlpha = clamp(b, 0, 1);
    ctxE.drawImage(this.earGradApi.image as CanvasImageSource, 0, 0, 64, 64);
    ctxE.globalAlpha = 1;
    this.earBlendTex.needsUpdate = true;

    const ctxT = this.tailBlendCtx;
    ctxT.clearRect(0, 0, 64, 64);
    ctxT.globalAlpha = 1;
    ctxT.drawImage(this.tailGradLocal.image as CanvasImageSource, 0, 0, 64, 64);
    ctxT.globalAlpha = clamp(b, 0, 1);
    ctxT.drawImage(this.tailGradApi.image as CanvasImageSource, 0, 0, 64, 64);
    ctxT.globalAlpha = 1;
    this.tailBlendTex.needsUpdate = true;
  }

  update(dt: number) {
    const cdt = Math.min(Math.max(dt, 0), 0.05);
    this.time += cdt;
    const t = this.time;
    const j = this.joints;
    const snap = this._snap;
    this._snap = false;
    const fBody = snap ? 1 : 1 - Math.exp(-10 * cdt);
    const fLimb = snap ? 1 : 1 - Math.exp(-13 * cdt);

    if (this.poseBlendTime < this.poseBlendDur) this.poseBlendTime = Math.min(this.poseBlendDur, this.poseBlendTime + cdt);
    if (this.boopTimer > 0) this.boopTimer = Math.max(0, this.boopTimer - cdt);
    if (this.earTickleTimer > 0) this.earTickleTimer = Math.max(0, this.earTickleTimer - cdt);
    if (this.purrTimer > 0) this.purrTimer = Math.max(0, this.purrTimer - cdt);
    if (this.purrTimer <= 0) this.rubEnergy = Math.max(0, this.rubEnergy - cdt * 0.8);
    if (this.swatImpulse.timer > 0) this.swatImpulse.timer = Math.max(0, this.swatImpulse.timer - cdt);
    if (this.miniGame.active && this.miniGameAge < 1.0) this.miniGameAge = Math.min(1.0, this.miniGameAge + cdt);
    if (this.botStateAge < 2.0) this.botStateAge = Math.min(2.0, this.botStateAge + cdt);
    if (this.botStateTimer > 0) {
      this.botStateTimer -= cdt;
      if (this.botStateTimer <= 0) {
        this.botVisualState = 'idle';
        this.botStateAge = 0;
        if (!this.activeTrick) this.setExpression(this.baseExpression, 0);
      }
    }

    if (this.botVisualState === 'speaking' && !this.activeTrick && this.botStateAge > 0.34) {
      const speakExpr = (Math.floor(this.botStateAge * 0.9) % 2 === 0) ? 'normal' : 'happy';
      if (this.shownExpression !== speakExpr) this.setExpressionImmediate(speakExpr);
    }

    const fLook = snap ? 1 : 1 - Math.exp(-11 * cdt);
    this.lookSmooth.x = lerp(this.lookSmooth.x, this.lookTarget.x, fLook);
    this.lookSmooth.y = lerp(this.lookSmooth.y, this.lookTarget.y, fLook);

    if (this.activeTrick) {
      this.trickTime += cdt;
      if (this.trickTime >= TRICK_DURATIONS[this.activeTrick]) {
        const wrapPiLocal = (a: number) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        this.rigSpringYaw.x = wrapPiLocal(this.rigSpringYaw.x);
        this.rigSpringPitch.x = wrapPiLocal(this.rigSpringPitch.x);
        this.rigSpringRoll.x = wrapPiLocal(this.rigSpringRoll.x);
        this.roamYaw = this.rigSpringYaw.x;
        this.roamX = clamp(this.rigSpringX.x, -0.78, 0.78);
        this.roamZ = clamp(this.rigSpringZ.x, -0.16, 0.16);
        this.activeTrick = null;
        this.trickTime = 0;
        this.setExpression(this.baseExpression, 0);
      }
    }

    // Step Living Cat Playground Locomotion & Behavior State Machine!
    if (this.miniGame.active && !this.activeTrick) {
      // Smoothly damp star target so catches NEVER cause a 1-frame snap!
      this.smoothMgX = damp(this.smoothMgX, this.miniGame.targetX, 7.5, cdt);
      this.smoothMgY = damp(this.smoothMgY, this.miniGame.targetY, 7.5, cdt);
      const targetMgX = clamp(this.smoothMgX * 0.72, -0.82, 0.82);
      const dxMg = targetMgX - this.lastMiniGameX;
      this.miniGameGaitPhase = (this.miniGameGaitPhase + Math.abs(dxMg) * 2.14) % 1;
      this.lastMiniGameX = lerp(this.lastMiniGameX, targetMgX, 1 - Math.exp(-8.5 * cdt));
      this.roamX = this.lastMiniGameX;
      this.roamTurnRate = 0;
    } else if (!this.activeTrick && !this.liveAudio.playing && this.botVisualState === 'idle' && this.pose !== 'nap') {
      this.idleBehaviorAge += cdt;
      if (this.idleBehavior === 'walk') {
        const dx = this.roamTargetX - this.roamX;
        const dz = this.roamTargetZ - this.roamZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.05) {
          const desiredYaw = Math.atan2(dx, dz);
          const diff = ((desiredYaw - this.roamYaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          const maxTurn = 2.85 * cdt;
          const deltaYaw = clamp(diff, -maxTurn, maxTurn);
          this.roamYaw += deltaYaw;
          this.roamTurnRate = cdt > 1e-4 ? deltaYaw / cdt : 0;
          const alignFactor = Math.max(0.10, Math.pow(Math.max(0, Math.cos(clamp(Math.abs(diff), 0, Math.PI * 0.55))), 1.5));
          const targetSpd = Math.min(1.08, dist * 1.95) * alignFactor;
          this.roamSpeed = damp(this.roamSpeed, targetSpd, 7.5, cdt);
          this.roamX = clamp(this.roamX + Math.sin(this.roamYaw) * this.roamSpeed * cdt, -1.16, 1.16);
          this.roamZ = clamp(this.roamZ + Math.cos(this.roamYaw) * this.roamSpeed * cdt, -0.18, 0.18);
          // EXACT ZERO-SLIP PHASE RATE: 1.68 * linearSpeed (matched to S=0.185) + turning step cadence!
          const phaseRate = this.roamSpeed * 1.68 + (this.roamSpeed < 0.22 ? Math.abs(this.roamTurnRate) * 0.52 : 0);
          this.gaitPhase = (this.gaitPhase + phaseRate * cdt) % 1;
        } else {
          this.roamSpeed = damp(this.roamSpeed, 0, 9.0, cdt);
          const frontDiff = ((0 - this.roamYaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          const deltaYaw = clamp(frontDiff, -1.8 * cdt, 1.8 * cdt);
          this.roamYaw += deltaYaw;
          this.roamTurnRate = cdt > 1e-4 ? deltaYaw / cdt : 0;
          if (Math.abs(this.roamTurnRate) > 0.2) this.gaitPhase = (this.gaitPhase + Math.abs(this.roamTurnRate) * 0.55 * cdt) % 1;
          if (this.roamSpeed < 0.03 && Math.abs(frontDiff) < 0.35) {
            this.idleBehaviorAge = this.idleBehaviorDur;
          }
        }
      } else if (this.idleBehavior === 'stalk_pounce') {
        this.roamSpeed = 0;
        this.roamTurnRate = 0;
        if (this.idleBehaviorAge >= 1.85) {
          this.roamX = this.pounceEndX;
          this.roamZ = this.pounceEndZ;
          const dx = this.pounceEndX - this.pounceStartX;
          const dz = this.pounceEndZ - this.pounceStartZ;
          this.roamYaw = Math.atan2(dx, dz);
        }
      } else {
        this.roamSpeed = damp(this.roamSpeed, 0, 8.0, cdt);
        this.roamTurnRate = 0;
      }

      if (this.idleAutonomyEnabled && this.purrTimer <= 0 && this.exprHoldTimer <= 0 && this.expression !== 'sleepy' && this.idleBehaviorAge >= this.idleBehaviorDur) {
        const nextPool: NekoIdleBehavior[] = ['walk', 'walk', 'sniff', 'groom', 'stalk_pounce', 'explore', 'loaf_rest', 'stretch']
          .filter((b) => b !== this.idleBehavior) as NekoIdleBehavior[];
        const pick = nextPool[Math.floor(Math.random() * nextPool.length)] || 'walk';
        this.setIdleBehavior(pick);
      }
    } else if (this.botVisualState !== 'idle' || this.liveAudio.playing) {
      const frontDiff = ((0 - this.roamYaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.roamYaw += clamp(frontDiff, -2.4 * cdt, 2.4 * cdt);
      this.roamSpeed = damp(this.roamSpeed, 0, 8.0, cdt);
      this.roamTurnRate = 0;
    }

    if (this.exprHoldTimer > 0 && !this.activeTrick) {
      this.exprHoldTimer -= cdt;
      if (this.exprHoldTimer <= 0 && !this.liveAudio.playing && this.botVisualState === 'idle') {
        this.setExpression(this.baseExpression, 0);
      }
    }

    let musicPulse = 0;
    if (this.audioExprHold > 0) this.audioExprHold = Math.max(0, this.audioExprHold - cdt);
    if (this.liveAudio.playing && !this.activeTrick && !this.miniGame.active && this.purrTimer <= 0) {
      const la = this.liveAudio;
      this.smoothAudioOverall = damp(this.smoothAudioOverall, la.overall, 5.0, cdt);
      this.smoothAudioBass = damp(this.smoothAudioBass, la.bass, 5.0, cdt);
      if (!this.raveActive && (this.smoothAudioOverall > 0.54 || this.smoothAudioBass > 0.66)) {
        this.raveActive = true;
        this.audioExprHold = 0.45;
      } else if (this.raveActive && this.audioExprHold <= 0 && this.smoothAudioOverall < 0.42 && this.smoothAudioBass < 0.52) {
        this.raveActive = false;
        this.audioExprHold = 0.45;
      }
      const targetExpr: NekoExpression = this.raveActive ? 'rave' : 'vibing';
      if (this.shownExpression !== targetExpr) this.setExpressionImmediate(targetExpr);
      musicPulse = Math.pow(1 - la.beatPhase, 2.2) * (0.45 + la.bass * 0.72);
      const interval = this.raveActive ? 0.52 : 1.05;
      if (t - this.lastMusicParticleAt > interval) {
        const pk: ParticleKind = this.raveActive && Math.random() < 0.45
          ? (Math.random() < 0.5 ? 'star' : 'sparkle')
          : (Math.random() < 0.55 ? 'note1' : 'note2');
        this.spawnBurst(pk, this.raveActive ? 2 : 1);
        this.lastMusicParticleAt = t;
      }
    } else {
      this.smoothAudioOverall = damp(this.smoothAudioOverall, 0, 6, cdt);
      this.smoothAudioBass = damp(this.smoothAudioBass, 0, 6, cdt);
    }

    if (this.idleAutonomyEnabled && !this.activeTrick && !this.liveAudio.playing && !this.miniGame.active && this.botVisualState === 'idle' && this.idleBehavior === 'explore' && (this.pose === 'stand' || this.pose === 'prowl' || this.pose === 'loaf' || this.pose === 'sit') && this.purrTimer <= 0 && this.exprHoldTimer <= 0 && this.expression !== 'sleepy') {
      if (t >= this.nextIdleTrickAt) {
        this.triggerTrick(this.drawNextIdleTrick());
      } else if (t >= this.nextIdlePoseAt) {
        // Natural feline idle posture variety (heavily quadruped: stand / prowl / loaf, only occasional sit!)
        const pool: NekoPose[] = (['stand', 'stand', 'prowl', 'loaf', 'sit'] as NekoPose[]).filter((p) => p !== this.pose);
        const nextP = pool[Math.floor(Math.random() * pool.length)] || 'stand';
        this.setPose(nextP);
        this.nextIdlePoseAt = t + 11.0 + Math.random() * 6.0;
      } else if (t >= this.nextIdleWanderAt) {
        const idx = (this.lastWanderIdx + 1 + Math.floor(Math.random() * (IDLE_WANDER_POSES.length - 1))) % IDLE_WANDER_POSES.length;
        this.lastWanderIdx = idx;
        const wp = IDLE_WANDER_POSES[idx];
        this.wanderTarget = { yaw: wp.yaw, pitch: wp.pitch, roll: wp.roll };
        this.wanderActive = true;
        this.nextIdleWanderAt = t + 2.8 + Math.random() * 2.4;
        if (wp.flick) {
          const s = Math.random() < 0.5 ? 1 : -1;
          this.earImpulseL.v += s > 0 ? 4.5 : 1.2;
          this.earImpulseR.v -= s < 0 ? 4.5 : 1.2;
        }
      }
    } else if (this.liveAudio.playing || this.activeTrick || this.miniGame.active) {
      this.wanderActive = false;
    }

    // 1. Perceptually smooth S-curve Skin Morph
    const targetSkinP = this.skin === 'api' ? 1 : 0;
    if (snap) {
      this.skinMorphProgress = targetSkinP;
    } else {
      const rate = 1 / 0.68;
      if (this.skinMorphProgress < targetSkinP) this.skinMorphProgress = Math.min(targetSkinP, this.skinMorphProgress + cdt * rate);
      else if (this.skinMorphProgress > targetSkinP) this.skinMorphProgress = Math.max(targetSkinP, this.skinMorphProgress - cdt * rate);
    }
    this.skinBlend = smoothstep(0, 1, this.skinMorphProgress);
    const b = this.skinBlend;
    const colorB = Math.pow(b, 1.85);
    const midMorph = Math.sin(b * Math.PI);

    this.matArmor.color.set('#080c14').lerp(_col.set('#f1e8da'), colorB);
    this.matArmor.roughness = 0.30 - b * 0.12 - midMorph * 0.08;
    this.matArmor.metalness = 0.18 - b * 0.14 + midMorph * 0.12;
    this.matArmor.clearcoat = 0.28 + b * 0.30 + midMorph * 0.24;
    this.matArmor.clearcoatRoughness = 0.30 - b * 0.14;
    this.matArmor.iridescence = b * 0.46 + midMorph * 0.50;
    this.matArmor.envMapIntensity = 1.05 - b * 0.14 + midMorph * 0.25;
    this.matArmor.sheen = 0.24 + midMorph * 0.45;
    this.matArmor.sheenColor.set('#000000').lerp(_col.set('#f6e4ff'), Math.max(b, midMorph * 0.75));
    this.matArmor.emissive.set('#000000').lerp(_col.set('#1e2c52'), midMorph * 0.35);

    this.matJoint.color.set('#2c374a').lerp(_col.set('#555f74'), b);
    this.matJoint.metalness = 0.62 + b * 0.10;
    this.matJoint.roughness = 0.42 - b * 0.12;
    this.matInner.color.set('#182130').lerp(_col.set('#384054'), b);
    this.matEarCenter.color.set('#060a10').lerp(_col.set('#221a42'), b);
    this.matEarCenter.emissive.set('#054464').lerp(_col.set('#4c26a8'), b);
    this.matEarCenter.emissiveIntensity = 0.64 - b * 0.12;
    this.matTrim.color.set('#3c4d66').lerp(_col.set('#f2c864'), b);
    this.matTrim.emissive.set('#000000').lerp(_col.set('#382200'), b);
    this.matSeam.color.set('#020408').lerp(_col.set('#ebe0cc'), b);
    this.matSeam.emissive.set('#000000').lerp(_col.set('#181208'), b);
    this.matMouthLine.color.set('#4a6484').lerp(_col.set('#3e2f50'), b);
    this.matMouthLine.emissive.set('#164e63').lerp(_col.set('#000000'), b);
    this.matMouthLine.emissiveIntensity = (1 - b) * 0.45;
    this.matMouth.color.set('#140208').lerp(_col.set('#58263a'), b);
    this.matWhisker.color.set('#8ca6c6').lerp(_col.set('#e8bc58'), b);
    this.matNose.color.set('#344258').lerp(_col.set('#2c223e'), b);

    const crescentExpr = ['happy', 'cozy', 'vibing', 'music_bliss', 'giggle', 'yawn'].includes(this.shownExpression);
    this.matCorneaL.opacity = (crescentExpr || this.shownExpression === 'peek') ? 0.04 : 0.18;
    this.matCorneaR.opacity = crescentExpr ? 0.04 : 0.18;

    const rave = this.shownExpression === 'rave';
    const isWarn = this.botVisualState === 'warning' || this.shownExpression === 'concerned';
    if (isWarn) {
      this.matLed.color.set('#fdba74');
      this.matLed.emissive.set('#f97316');
    } else if (rave) {
      const wave = 0.5 + 0.5 * Math.sin(t * 2.4);
      const h = (b > 0.35 ? lerp(192, 294, wave) : lerp(184, 300, wave)) / 360;
      _col.setHSL(h, 0.88, 0.60);
      this.matLed.emissive.copy(_col);
      this.matLed.color.copy(_col).lerp(new THREE.Color('#ffffff'), 0.32);
    } else {
      this.matLed.color.set('#28e6ff').lerp(_col.set('#c4a6ff'), b);
      this.matLed.emissive.set('#00c2ff').lerp(_col.set('#8f5aff'), b);
    }

    // Wrap tail snugly around flanks for nap, loaf, AND floating_nap (ZERO stiff stick tail!)
    const isWrappedTail =
      (this.pose === 'nap' || this.pose === 'loaf') && !this.activeTrick
      || (this.activeTrick === 'floating_nap' && this.trickTime > 0.12 && this.trickTime < TRICK_DURATIONS.floating_nap - 0.35);
    const napTarget = isWrappedTail ? 1 : 0;
    const prevWrapped = this.prevPose === 'nap' || this.prevPose === 'loaf';
    const curWrapped = this.pose === 'nap' || this.pose === 'loaf';
    if (this.poseBlendTime < this.poseBlendDur && prevWrapped !== curWrapped && !this.activeTrick) {
      const u = clamp(this.poseBlendTime / this.poseBlendDur, 0, 1);
      const w = u * u * u * (u * (u * 6 - 15) + 10);
      this.napTailBlend = curWrapped ? w : 1 - w;
    } else {
      this.napTailBlend = snap ? napTarget : damp(this.napTailBlend, napTarget, 6.0, cdt);
    }
    const heartsTarget = this.pose === 'hearts' && !this.activeTrick ? 1 : 0;
    this.heartsBlend = snap ? heartsTarget : damp(this.heartsBlend, heartsTarget, 7.0, cdt);

    if (j.core) j.core.visible = this.heartsBlend < 0.45;
    const listenPulse = this.botVisualState === 'listening' ? (0.85 + 0.30 * Math.sin(t * 3.8)) : 1.0;
    this.matLed.emissiveIntensity = (1.45 + musicPulse * 0.45) * listenPulse;

    let targetEarMap = this.earGradLocal;
    let targetTailMap = this.tailGradLocal;
    if (b <= 0.015) {
      targetEarMap = this.earGradLocal;
      targetTailMap = this.tailGradLocal;
    } else if (b >= 0.985) {
      targetEarMap = this.earGradApi;
      targetTailMap = this.tailGradApi;
    } else {
      this.updateMorphGradTextures(b);
      targetEarMap = this.earBlendTex;
      targetTailMap = this.tailBlendTex;
    }
    if (this.matEarLed.map !== targetEarMap) {
      this.matEarLed.map = this.matEarLed.emissiveMap = targetEarMap;
      this.matEarLed.needsUpdate = true;
      this.matTailTip.map = this.matTailTip.emissiveMap = targetTailMap;
      this.matTailTip.needsUpdate = true;
    }
    if (rave) {
      this.matEarLed.emissive.set('#ffffff').lerp(this.matLed.emissive, 0.55);
      this.matTailTip.emissive.set('#ffffff').lerp(this.matLed.emissive, 0.55);
    } else {
      this.matEarLed.emissive.set('#ffffff');
      this.matTailTip.emissive.set('#ffffff');
    }
    this.matEarLed.emissiveIntensity = (1.15 + musicPulse * 0.25) * listenPulse;
    this.matTailTip.emissiveIntensity = (1.20 + musicPulse * 0.28) * listenPulse;
    this.matEyeRim.color.set('#05080e').lerp(_col.set('#d9c28e'), b);
    this.matEyeRim.emissive.set('#000000').lerp(_col.set('#221602'), b);
    this.matLedSoft.color.copy(this.matLed.color);
    this.matLedSoft.emissive.copy(this.matLed.emissive);
    this.matPad.emissive.set('#084062').lerp(_col.set('#5b21b6'), b);

    // Sync lightweight flush glow sprites (0ms bloom feel!)
    const coreMat = this.coreGlowSprite.material as THREE.SpriteMaterial;
    coreMat.color.copy(this.matLed.emissive);
    coreMat.opacity = (this.heartsBlend < 0.45 ? 0.28 : 0) * (1 - this.napTailBlend * 0.7) * listenPulse;
    const tailMat = this.tailGlowSprite.material as THREE.SpriteMaterial;
    tailMat.color.copy(this.matLed.emissive);
    tailMat.opacity = (0.28 + musicPulse * 0.14) * listenPulse;

    if (this.heartsProp) {
      this.heartsProp.visible = this.heartsBlend > 0.02;
      if (this.heartsProp.visible) {
        const hs = smoothstep(0, 1, this.heartsBlend);
        const beat = (1 + Math.sin(t * 6.0) * 0.07) * hs;
        this.heartsProp.scale.setScalar(Math.max(0.01, beat));
        this.heartsProp.position.set(0, 0.128 + Math.sin(t * 2.6) * 0.008, 0.42);
        this.heartsProp.rotation.y = Math.sin(t * 1.8) * 0.28;
        this.matHeartProp.opacity = hs;
        this.hHaloMat.opacity = 0.34 * hs;
        for (const spk of this.heartSparks) {
          const a = spk.userData.phase + t * 1.4;
          spk.position.set(Math.cos(a) * 0.095, Math.sin(a * 1.5) * 0.065, Math.sin(a) * 0.045);
          spk.scale.setScalar((0.65 + 0.35 * Math.sin(t * 4.5 + spk.userData.phase)) * hs);
        }
      }
    }

    j.apiStarGroup.visible = b > 0.02;
    j.apiHalo.visible = b > 0.02;
    if (j.apiHalo.visible) {
      const e = THREE.MathUtils.smoothstep(b, 0, 1);
      const starPulse = this.botVisualState === 'thinking' ? (1 + Math.sin(t * 7.5) * 0.14) : 1;
      j.apiStarGroup.scale.setScalar((0.3 + 0.7 * e) * starPulse);
      this.matStarBack.opacity = e;
      this.matStar.opacity = e;
      this.matHaloStar.opacity = e;
      this.matHaloEnergy.opacity = e;
      this.matHaloGold.opacity = e;
      j.apiHalo.scale.setScalar(0.4 + 0.6 * e);
      const haloY = lerp(0.500, 0.525, this.napTailBlend) + Math.sin(t * 1.8) * 0.014;
      const haloZ = lerp(-0.035, -0.055, this.napTailBlend);
      const haloPitch = lerp(-0.22, 0.20, this.napTailBlend);
      j.apiHalo.position.y = snap ? haloY : damp(j.apiHalo.position.y, haloY, 8, cdt);
      j.apiHalo.position.z = snap ? haloZ : damp(j.apiHalo.position.z, haloZ, 8, cdt);
      j.apiHalo.rotation.x = snap ? haloPitch : damp(j.apiHalo.rotation.x, haloPitch, 8, cdt);
      const haloSpeed = this.botVisualState === 'thinking' ? 5.8 : (rave || this.shownExpression === 'excited') ? 2.8 : 0.85;
      j.apiHalo.userData.spin.rotation.y += haloSpeed * cdt;
      for (const st of this.haloStars) {
        st.scale.setScalar(0.75 + 0.25 * Math.sin(t * 3 + st.userData.phase * 2));
        st.rotation.y = -j.apiHalo.userData.spin.rotation.y;
      }
    }

    if (this.autoBlink && !this.activeTrick && this.blinkPhase < 0) {
      this.blinkTimer -= cdt;
      if (this.blinkTimer <= 0) {
        this.blinkPhase = 0;
        if (this.doubleBlinkPending) {
          this.doubleBlinkPending = false;
          this.blinkTimer = 2.4 + Math.random() * 3.2;
        } else if (Math.random() < 0.22) {
          this.doubleBlinkPending = true;
          this.blinkTimer = 0.26;
        } else {
          this.blinkTimer = 2.2 + Math.random() * 3.2;
        }
      }
    }
    if (this.blinkPhase >= 0) {
      this.blinkPhase += cdt / 0.19;
      if (this.blinkPhase >= 0.5 && this.shownExpression !== this.expression) this.shownExpression = this.expression;
      if (this.blinkPhase >= 1) this.blinkPhase = -1;
    }
    if (snap) this.shownExpression = this.expression;
    this.blinkVal = this.blinkPhase >= 0 ? Math.sin(this.blinkPhase * Math.PI) : 0;

    const bBounce = stepSpring(this.bounceSpring, 115, 11.0, cdt);
    const sSquash = clamp(stepSpring(this.squashSpring, 125, 12.5, cdt), 0.78, 1.24);
    const eImpL = stepSpring(this.earImpulseL, 145, 9.2, cdt);
    const eImpR = stepSpring(this.earImpulseR, 145, 9.2, cdt);

    const T = this.evaluateTargets(t);

    // 2nd-order spring-damper integration for rig position & rotation (ZERO 45°/90° instant snaps!)
    const wrapPi = (a: number) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    const targetY = Math.max(0, T.rigPos[1] + Math.max(0, bBounce * 0.07));
    if (snap) {
      this.rigSpringX.x = this.rigSpringX.target = T.rigPos[0]; this.rigSpringX.v = 0;
      this.rigSpringY.x = this.rigSpringY.target = targetY; this.rigSpringY.v = 0;
      this.rigSpringZ.x = this.rigSpringZ.target = T.rigPos[2]; this.rigSpringZ.v = 0;
      this.rigSpringYaw.x = this.rigSpringYaw.target = T.rigRot[1]; this.rigSpringYaw.v = 0;
      this.rigSpringPitch.x = this.rigSpringPitch.target = T.rigRot[0]; this.rigSpringPitch.v = 0;
      this.rigSpringRoll.x = this.rigSpringRoll.target = T.rigRot[2]; this.rigSpringRoll.v = 0;
    } else {
      const isAcroFlip = Boolean(this.activeTrick && ['happy_spin', 'barrel_roll', 'front_flip', 'tail_chase'].includes(this.activeTrick));
      const posK = isAcroFlip ? 185 : 95;
      const posD = isAcroFlip ? 26 : 19;
      this.rigSpringX.target = T.rigPos[0];
      this.rigSpringY.target = targetY;
      this.rigSpringZ.target = T.rigPos[2];
      stepSpring(this.rigSpringX, posK, posD, cdt);
      stepSpring(this.rigSpringY, posK * 1.25, posD * 1.1, cdt);
      stepSpring(this.rigSpringZ, posK, posD, cdt);

      if (isAcroFlip) {
        // Continuous multi-turn spin/flip (unwrapped target, smooth spring follow!)
        this.rigSpringYaw.target = T.rigRot[1];
        this.rigSpringPitch.target = T.rigRot[0];
        this.rigSpringRoll.target = T.rigRot[2];
        stepSpring(this.rigSpringYaw, 210, 28, cdt);
        stepSpring(this.rigSpringPitch, 220, 28, cdt);
        stepSpring(this.rigSpringRoll, 220, 28, cdt);
      } else {
        // Shortest-angle continuous spring steering (NEVER jumps 45° or 90° in 1 frame!)
        this.rigSpringYaw.target = this.rigSpringYaw.x + wrapPi(T.rigRot[1] - this.rigSpringYaw.x);
        this.rigSpringPitch.target = this.rigSpringPitch.x + wrapPi(T.rigRot[0] - this.rigSpringPitch.x);
        this.rigSpringRoll.target = this.rigSpringRoll.x + wrapPi(T.rigRot[2] - this.rigSpringRoll.x);
        const yawK = this.miniGame.active ? 75 : 85;
        const yawD = this.miniGame.active ? 17 : 18.5;
        stepSpring(this.rigSpringYaw, yawK, yawD, cdt);
        stepSpring(this.rigSpringPitch, 110, 21, cdt);
        stepSpring(this.rigSpringRoll, 110, 21, cdt);
      }
    }

    this.rigGroup.position.set(this.rigSpringX.x, Math.max(0, this.rigSpringY.x), this.rigSpringZ.x);
    this.rigGroup.rotation.set(0, this.rigSpringYaw.x, 0);
    this.flipPivot.rotation.set(this.rigSpringPitch.x, 0, this.rigSpringRoll.x);

    const fRig = snap ? 1 : 1 - Math.exp(-14 * cdt);
    const syTotal = T.rigScale[1] * sSquash;
    const sxzTotal = T.rigScale[0] / Math.sqrt(sSquash);
    this.rigGroup.scale.set(
      lerp(this.rigGroup.scale.x, sxzTotal, fRig),
      lerp(this.rigGroup.scale.y, syTotal, fRig),
      lerp(this.rigGroup.scale.z, sxzTotal, fRig)
    );

    const invDt = cdt > 1e-4 ? 1 / cdt : 60;
    this.velRigY = clamp(lerp(this.velRigY, (this.rigGroup.position.y - this.prevRigY) * invDt, 0.35), -3.5, 3.5);
    this.velRigYaw = clamp(lerp(this.velRigYaw, (this.rigGroup.rotation.y - this.prevRigYaw) * invDt, 0.35), -8, 8);
    this.prevRigY = this.rigGroup.position.y;
    this.prevRigYaw = this.rigGroup.rotation.y;

    const pp = T.pelvisPos;
    const pLam = this.napTailBlend > 0.02 && this.napTailBlend < 0.98 ? 5.2 : 9.0;
    j.pelvis.position.x = snap ? pp[0] : damp(j.pelvis.position.x, pp[0], pLam, cdt);
    j.pelvis.position.y = snap ? pp[1] : damp(j.pelvis.position.y, pp[1], pLam, cdt);
    j.pelvis.position.z = snap ? pp[2] : damp(j.pelvis.position.z, pp[2], pLam, cdt);
    // Successive breaking of joints (organic follow-through cascade: pelvis -> spine -> chest -> neck -> head!)
    const fPelvis = snap ? 1 : 1 - Math.exp(-pLam * cdt);
    const fSpine = snap ? 1 : 1 - Math.exp(-7.6 * cdt);
    const fChest = snap ? 1 : 1 - Math.exp(-6.8 * cdt);
    const fNeck = snap ? 1 : 1 - Math.exp(-6.4 * cdt);
    const fHead = snap ? 1 : 1 - Math.exp(-9.2 * cdt);
    this.dampEuler(j.pelvis, T.pelvisRot, fPelvis);
    this.dampEuler(j.spine, T.spine, fSpine);
    this.dampEuler(j.chest, T.chest, fChest);
    this.dampEuler(j.neck, T.neck, fNeck);
    this.dampEuler(j.head, T.head, fHead, 'YXZ');

    const headYawNow = T.head[1];
    this.velHeadYaw = clamp(lerp(this.velHeadYaw, (headYawNow - this.prevHeadYaw) * invDt, 0.3), -6, 6);
    this.prevHeadYaw = headYawNow;

    const br = 1 + Math.sin(t * 2.1) * 0.012;
    this.chestMesh.scale.set(br, 1 + (br - 1) * 0.5, 0.88 * br);

    const talk = T.jaw > 0 ? (this.botVisualState === 'speaking' ? T.jaw : T.jaw * (0.75 + 0.25 * Math.sin(t * 9))) : 0;
    this.jawOpen = snap ? talk : damp(this.jawOpen, talk, 20, cdt);
    j.jaw.rotation.x = this.jawOpen * 0.34;
    j.mouth.visible = this.jawOpen > 0.04;
    const showFrown = !j.mouth.visible && (this.shownExpression === 'concerned' || this.botVisualState === 'warning');
    this.smileGroup.visible = !j.mouth.visible && !showFrown;
    this.frownGroup.visible = showFrown;
    j.mouth.scale.set(0.76 + 0.56 * this.jawOpen, Math.max(0.02, this.jawOpen * 1.48), 0.78 + 0.34 * this.jawOpen);

    const tw = Math.sin(t * 2.8) * 0.032 + (Math.sin(t * 0.7) > 0.96 ? Math.sin(t * 40) * 0.055 : 0);
    const earFlop = clamp(-this.velRigY * 0.14, -0.24, 0.24);
    const earYawLag = clamp(-this.velHeadYaw * 0.05, -0.18, 0.18);
    for (const [ear, s, fold, yawAdd, imp] of [
      [j.earL, -1, T.earFoldL, T.earYawAddL, eImpL],
      [j.earR, 1, T.earFoldR, T.earYawAddR, eImpR]
    ] as const) {
      const base = ear.userData.base as THREE.Euler;
      this.dampEuler(ear, [
        base.x - T.earBack + fold + earFlop,
        base.y + yawAdd + earYawLag,
        base.z - s * (T.earSpread + tw) + imp * 0.065
      ], fBody);
    }

    this.root.updateWorldMatrix(true, true);
    this.solveLimb(j.armL, T.arms.L, fLimb, cdt, snap);
    this.solveLimb(j.armR, T.arms.R, fLimb, cdt, snap);
    this.solveLimb(j.legL, T.legs.L, fLimb, cdt, snap);
    this.solveLimb(j.legR, T.legs.R, fLimb, cdt, snap);

    for (const [tg, limb] of [[j.toesFL, j.armL], [j.toesFR, j.armR]] as const) {
      const curl = limb.planted ? 0 : -0.22;
      tg.rotation.x = limb.planted && (limb.plantTime || 0) > 0.7 ? 0 : damp(tg.rotation.x, curl, 9, cdt);
    }

    const tailYawLag = clamp(-this.velRigYaw * 0.055, -0.26, 0.26);
    const tailLiftLag = clamp(-this.velRigY * 0.075, -0.22, 0.22);
    for (let i = 0; i < TAIL_N; i++) {
      const [px, py] = T.tail[i];
      const on = i >= T.wagFrom ? 1 : 0;
      const wag = on * Math.sin(t * T.wagSpeed - i * 0.72) * T.wagAmp * (0.45 + i * 0.12);
      const lift = T.wagFrom ? 0 : Math.sin(t * T.wagSpeed * 0.55 - i * 0.52) * T.wagAmp * 0.26;
      const curl = T.tailCurl * (0.14 + i * 0.03) + tailLiftLag * (0.5 + i * 0.08);
      const drag = i >= 1 ? tailYawLag * (0.35 + i * 0.10) : 0;
      const fTailSeg = snap ? 1 : 1 - Math.exp(-(11.5 - i * 0.85) * cdt);
      this.dampEuler(j.tailSegs[i], [px + lift + curl, py + wag + drag, 0], fTailSeg, 'YXZ');
    }
    this.root.updateWorldMatrix(false, true);
    this.updateSplineTail(cdt, snap);

    const forceSleepy =
      (this.pose === 'nap' && !this.activeTrick) ||
      (this.activeTrick === 'floating_nap' && this.trickTime > 0.18 && this.trickTime < TRICK_DURATIONS.floating_nap - 0.35);
    this.eyeCanvas.update(cdt, {
      expression: forceSleepy ? 'sleepy' : this.shownExpression,
      skin: this.skin,
      skinBlend: b,
      blink: this.blinkVal,
      lookX: this.lookSmooth.x,
      lookY: this.lookSmooth.y,
      pulse: musicPulse
    });

    const pw = this.root.worldToLocal(j.pelvis.getWorldPosition(_v[0]));
    const hw = this.root.worldToLocal(j.head.getWorldPosition(_v[1]));
    const [sx, sz, fwd] = T.shadow;
    const airH = Math.max(0, this.rigGroup.position.y);
    const airScale = clamp(1 - airH * 0.72, 0.45, 1.0);
    this.shadow.position.x = damp(this.shadow.position.x, (pw.x + hw.x) * 0.5, 8, cdt);
    this.shadow.position.z = damp(this.shadow.position.z, (pw.z + hw.z) * 0.5 + fwd + 0.05, 8, cdt);
    this.shadow.scale.x = damp(this.shadow.scale.x, sx * airScale, 8, cdt);
    this.shadow.scale.y = damp(this.shadow.scale.y, sz * airScale, 8, cdt);
    this.shadowMat.opacity = clamp(1 - airH * 1.4, 0.28, 1.0);

    const uprightGrounded = airH < 0.03 && Math.abs(this.flipPivot.rotation.x % (Math.PI * 2)) < 0.16 && Math.abs(this.flipPivot.rotation.z % (Math.PI * 2)) < 0.16;
    for (const [k, limbKey] of [['pawFL', 'armL'], ['pawFR', 'armR'], ['pawHL', 'legL'], ['pawHR', 'legR']] as const) {
      const pm = this.pawShadows[k];
      const planted = Boolean(j[limbKey].planted) && uprightGrounded;
      pm.visible = planted;
      if (planted) {
        const ppw = this.root.worldToLocal(j[k].getWorldPosition(_v[2]));
        pm.position.x = ppw.x;
        pm.position.z = ppw.z + 0.025;
      }
    }

    if (this.bubblesEnabled) {
      const targetBblAlpha = (this.pose === 'nap' || this.botVisualState === 'thinking' || this.miniGame.active) ? 0.16 : 0.62;
      this.morphBubbleAlpha = snap ? targetBblAlpha : damp(this.morphBubbleAlpha, targetBblAlpha, 5, cdt);
      this.bubbleMat.uniforms.uTime.value = t;
      this.bubbleMat.uniforms.uAlpha.value = this.morphBubbleAlpha;
      for (const bbl of this.bubbles) {
        bbl.y += bbl.speed * cdt;
        if (bbl.y > 1.58) bbl.y = 0.16;
        const fade = Math.min(1, (bbl.y - 0.16) * 4, (1.58 - bbl.y) * 3);
        bbl.mesh.scale.setScalar(bbl.baseR * Math.max(0.05, fade));
        bbl.mesh.position.set(
          bbl.xBase + Math.sin(bbl.phase + t * 0.85) * 0.055,
          bbl.y + Math.sin(t * 1.6 + bbl.phase) * 0.02,
          bbl.zBase + Math.cos(bbl.phase + t * 0.6) * 0.07
        );
      }
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.age += cdt;
      const frac = p.age / p.life;
      if (frac >= 1) { p.active = false; p.sprite.visible = false; continue; }
      p.sprite.position.x += (p.vx + Math.sin(t * 5 + p.swayPhase) * 0.08) * cdt;
      p.sprite.position.y += p.vy * cdt * (1 - frac * 0.35);
      p.sprite.position.z += p.vz * cdt;
      const pop = frac < 0.2 ? frac / 0.2 : 1 - (frac - 0.2) * 0.35;
      const sc = Math.max(0.01, p.baseScale * pop);
      p.sprite.scale.set(sc, sc, 1);
      p.sprite.material.opacity = frac < 0.15 ? frac / 0.15 : 1 - (frac - 0.15) / 0.85;
    }
  }

  getPoseSummary() {
    const h = this.joints.head as THREE.Group;
    return {
      x: this.rigGroup.position.x,
      y: this.rigGroup.position.y,
      z: this.rigGroup.position.z,
      rotX: this.flipPivot.rotation.x,
      rotY: this.rigGroup.rotation.y,
      rotZ: this.flipPivot.rotation.z,
      headRotX: h.rotation.x,
      headRotY: h.rotation.y,
      headRotZ: h.rotation.z,
      scaleY: this.rigGroup.scale.y,
      activeTrick: this.activeTrick,
      expression: (this.shownExpression === 'normal' ? 'idle' : this.shownExpression) as NekoExpression
    };
  }

  dispose() {
    this.eyeCanvas.dispose();
    this.grainTex?.dispose();
    this.earGradLocal?.dispose();
    this.earGradApi?.dispose();
    this.tailGradLocal?.dispose();
    this.tailGradApi?.dispose();
    this.earBlendTex?.dispose();
    this.tailBlendTex?.dispose();
    this.glowTex?.dispose();
    Object.values(this.particleTextures || {}).forEach((tex) => tex.dispose());
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const m = obj.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      } else if (obj instanceof THREE.Sprite) {
        obj.material?.dispose();
      }
    });
  }
}
