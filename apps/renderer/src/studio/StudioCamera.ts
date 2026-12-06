import * as THREE from "three";
import { NOINK } from "./rendering";

export type V3 = [number, number, number];

/** Reference pixel-scaled circle-of-confusion presets at 1080x1920. */
export const DOF_PRESETS = {
  WIDE: 0,
  MILD: 6,
  MEDIUM: 11,
  CLOSEUP: 14,
  EXTREME: 16,
} as const;

export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

export const smooth = (x: number): number => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

/** Reference symmetric smootherstep glide. */
export const glide = (u: number): number => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export const lerp3 = (a: V3, b: V3, t: number): V3 => {
  const k = clamp01(t);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

/** Continuous slow push-in factor since frame f0 (with optional soft-edged punch). */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35): number => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};

/** Dolly push: slides camera position toward look point by factor k. */
export const dolly = (
  pos: V3,
  look: V3,
  k: number,
  rest: Partial<{ fov: number; roll: number }> = {}
): { pos: V3; look: V3; fov?: number; roll?: number } => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

/** Zoom push: keeps camera position fixed while narrowing FOV by factor k. */
export const zoom = (
  pos: V3,
  look: V3,
  fov: number,
  k: number,
  rest: Partial<{ roll: number }> = {}
): { pos: V3; look: V3; fov: number; roll?: number } => ({
  pos,
  look,
  fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k),
  ...rest,
});

/** 7-frame alternating-sign impact kick envelope (times in seconds). */
export const kickAt = (tSec: number, kicks: [number, number][], fps = 30): number => {
  let a = 0;
  for (const [t0, g] of kicks) {
    const n = Math.floor((tSec - t0) * fps + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const applyKick = (
  cam: { pos: V3; look: V3; fov: number; roll: number },
  kickAmount: number
): { pos: V3; look: V3; fov: number; roll: number } => {
  if (!kickAmount) return cam;
  const d: V3 = [
    cam.look[0] - cam.pos[0],
    cam.look[1] - cam.pos[1],
    cam.look[2] - cam.pos[2],
  ];
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((cam.fov * Math.PI) / 360) * L * kickAmount;
  return {
    ...cam,
    look: [
      cam.look[0] - (d[2] / h) * m,
      cam.look[1] + 0.6 * m,
      cam.look[2] + (d[0] / h) * m,
    ],
    roll: cam.roll + kickAmount * 0.004,
  };
};

const _fwd = new THREE.Vector3();
const _fpt = new THREE.Vector3();

/** Subject bounding descriptor for 9:16 auto-framing. */
export interface FrameSubject {
  pos: V3;
  radius?: number;
  height?: number;
}

/** Options for frameSubjects9x16. */
export interface FrameSubjectsOpts {
  fov?: number;
  aspect?: number;
  horizontalFill?: number;
  verticalCenter?: number;
  elevationDeg?: number;
  azimuthDeg?: number;
  pad?: number;
}

/**
 * Computes a 9:16-safe camera pose from target subject bounds so characters
 * and hero props stay inside the horizontal edges and above the ~68% caption band.
 */
export function frameSubjects9x16(
  subjects: readonly FrameSubject[],
  opts: FrameSubjectsOpts = {}
): { pos: V3; look: V3; fov: number; focusPoint: V3 } {
  const fov = opts.fov ?? 40;
  const aspect = opts.aspect ?? 9 / 16;
  const horizontalFill = opts.horizontalFill ?? 0.68;
  const verticalCenter = opts.verticalCenter ?? 0.44;
  const elev = THREE.MathUtils.degToRad(opts.elevationDeg ?? 7);
  const azim = THREE.MathUtils.degToRad(opts.azimuthDeg ?? 0);
  const pad = opts.pad ?? 0.25;

  if (subjects.length === 0) {
    return { pos: [0, 1.6, 4.5], look: [0, 1.1, 0], fov, focusPoint: [0, 1.1, 0] };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const s of subjects) {
    const r = s.radius ?? 0.55;
    const h = s.height ?? 1.9;
    minX = Math.min(minX, s.pos[0] - r);
    maxX = Math.max(maxX, s.pos[0] + r);
    minY = Math.min(minY, s.pos[1]);
    maxY = Math.max(maxY, s.pos[1] + h);
    minZ = Math.min(minZ, s.pos[2] - r);
    maxZ = Math.max(maxZ, s.pos[2] + r);
  }

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const spanX = Math.max(0.8, maxX - minX + pad * 2);
  const spanY = Math.max(1.0, maxY - minY + pad * 2);
  const spanZ = Math.max(0.4, maxZ - minZ);

  const halfV = THREE.MathUtils.degToRad(fov) * 0.5;
  const tanV = Math.tan(halfV);
  const tanH = tanV * aspect;

  // Project horizontal span onto camera-right axis for given azimuth
  const projW = Math.abs(Math.cos(azim)) * spanX + Math.abs(Math.sin(azim)) * spanZ;
  const distH = (projW * 0.5) / (tanH * horizontalFill);
  const distV = (spanY * 0.5) / (tanV * 0.58);
  const dist = Math.max(2.0, distH, distV);

  // Shift lookY slightly downward so subjects sit in the upper-middle (~44% from top)
  const lookShiftY = (0.5 - verticalCenter) * (2 * dist * tanV);
  const look: V3 = [cx, cy - lookShiftY, cz];

  const horizDist = dist * Math.cos(elev);
  const pos: V3 = [
    look[0] + Math.sin(azim) * horizDist,
    look[1] + Math.sin(elev) * dist,
    look[2] + Math.cos(azim) * horizDist,
  ];

  return { pos, look, fov, focusPoint: [cx, cy, cz] };
}

/** Deterministic Catmull-Rom spline camera path for smooth crane/sweeping moves. */
export function splineCam(
  posPoints: readonly V3[],
  lookPoints: readonly V3[],
  t: number
): { pos: V3; look: V3 } {
  const u = clamp01(t);
  const pVecs = posPoints.map((p) => new THREE.Vector3(...p));
  const lVecs = lookPoints.map((l) => new THREE.Vector3(...l));
  const pCurve = new THREE.CatmullRomCurve3(pVecs, false, "catmullrom", 0.5);
  const lCurve = new THREE.CatmullRomCurve3(lVecs, false, "catmullrom", 0.5);
  const pv = pCurve.getPoint(u);
  const lv = lCurve.getPoint(u);
  return { pos: [pv.x, pv.y, pv.z], look: [lv.x, lv.y, lv.z] };
}

/** Circular orbital / crane camera helper around a world center. */
export function orbitCam(
  center: V3,
  radius: number,
  azimuthRad: number,
  height: number,
  lookOffset: V3 = [0, 0, 0]
): { pos: V3; look: V3 } {
  return {
    pos: [
      center[0] + Math.sin(azimuthRad) * radius,
      center[1] + height,
      center[2] + Math.cos(azimuthRad) * radius,
    ],
    look: [center[0] + lookOffset[0], center[1] + lookOffset[1], center[2] + lookOffset[2]],
  };
}

/** Deterministic spring curve (0 -> 1) with slight overshoot for snappy punch-ins. */
export function springPush(
  f: number,
  f0: number,
  durationFrames = 18,
  overshoot = 0.08
): number {
  const u = clamp01((f - f0) / Math.max(1, durationFrames));
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const decay = Math.exp(-5.2 * u);
  const osc = Math.cos(u * Math.PI * 2.2);
  return 1 - decay * (1 - overshoot * (1 - osc));
}

/** Deterministic layered-sine handheld micro-drift for held shots. */
export function handheldDrift(
  tSec: number,
  ampPos = 0.018,
  ampRoll = 0.0035,
  seed = 1
): { posOffset: V3; lookOffset: V3; rollOffset: number } {
  const s = seed * 1.37;
  const px = Math.sin(tSec * 1.15 + s) * 0.65 + Math.sin(tSec * 2.41 + s * 2.1) * 0.35;
  const py = Math.cos(tSec * 1.43 + s * 1.7) * 0.7 + Math.sin(tSec * 2.93 + s * 0.6) * 0.3;
  const pz = Math.sin(tSec * 0.87 + s * 2.9) * 0.5;
  const lx = Math.sin(tSec * 1.07 + s * 1.3) * 0.5;
  const ly = Math.cos(tSec * 1.31 + s * 2.4) * 0.5;
  const r = Math.sin(tSec * 0.95 + s * 1.9) * 0.7 + Math.cos(tSec * 2.11 + s) * 0.3;
  return {
    posOffset: [px * ampPos, py * ampPos * 0.75, pz * ampPos * 0.5],
    lookOffset: [lx * ampPos * 0.6, ly * ampPos * 0.6, 0],
    rollOffset: r * ampRoll,
  };
}

/** Adds handheldDrift offsets cleanly onto a camera state. */
export function applyDrift<T extends { pos: V3; look: V3; roll?: number }>(
  cam: T,
  drift: { posOffset: V3; lookOffset: V3; rollOffset: number }
): T & { roll: number } {
  return {
    ...cam,
    pos: [
      cam.pos[0] + drift.posOffset[0],
      cam.pos[1] + drift.posOffset[1],
      cam.pos[2] + drift.posOffset[2],
    ],
    look: [
      cam.look[0] + drift.lookOffset[0],
      cam.look[1] + drift.lookOffset[1],
      cam.look[2] + drift.lookOffset[2],
    ],
    roll: (cam.roll ?? 0) + drift.rollOffset,
  };
}

/** Apply camera pose, ensure NOINK layer visibility, and return thin-lens focus distance along view axis. */
export function applyCamera(
  cam: THREE.PerspectiveCamera,
  state: { pos: V3; look: V3; fov?: number; roll?: number; focusPoint?: V3 }
): { focusDistance: number; target: THREE.Vector3 } {
  const target = new THREE.Vector3(...state.look);
  cam.position.set(...state.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(target);
  if (state.roll) cam.rotateZ(state.roll);
  cam.fov = state.fov ?? 40;
  cam.near = 0.2;
  cam.far = 1500;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cam.layers.enable(NOINK);

  cam.getWorldDirection(_fwd);
  if (state.focusPoint) _fpt.set(...state.focusPoint);
  else _fpt.copy(target);
  const focusDistance = Math.max(0.3, _fpt.sub(cam.position).dot(_fwd));
  return { focusDistance, target };
}

// ---------------------------------------------------------------------------
// P0+ cinematography helpers
// ---------------------------------------------------------------------------

/** Smooth rack-focus: eased interpolation of focus distance between two subjects. */
export const rackFocus = (f: number, f0: number, dur: number, from: number, to: number): number =>
  from + (to - from) * glide((f - f0) / Math.max(1, dur));

/**
 * Trauma-based shake (squared trauma, layered noise). 	rauma 0..1 decays
 * naturally if driven by 	raumaDecay. Returns offsets for applyDrift.
 */
export function traumaShake(
  tSec: number,
  trauma: number,
  seed = 1,
  maxPos = 0.06,
  maxRoll = 0.012
): { posOffset: V3; lookOffset: V3; rollOffset: number } {
  const k = Math.max(0, Math.min(1, trauma)) ** 2;
  if (k <= 0) return { posOffset: [0, 0, 0], lookOffset: [0, 0, 0], rollOffset: 0 };
  const n = (a: number, b: number) =>
    Math.sin(tSec * a + seed * b) * 0.6 + Math.sin(tSec * a * 2.37 + seed * b * 1.9) * 0.4;
  return {
    posOffset: [n(31, 1.1) * maxPos * k, n(37, 2.3) * maxPos * k * 0.8, n(23, 3.7) * maxPos * k * 0.4],
    lookOffset: [n(29, 4.1) * maxPos * k * 0.7, n(41, 5.3) * maxPos * k * 0.7, 0],
    rollOffset: n(27, 6.7) * maxRoll * k,
  };
}

/** Trauma value that jumps to peak at 0 and decays exponentially. */
export const traumaDecay = (f: number, f0: number, peak = 1, halfLife = 9): number =>
  f < f0 ? 0 : peak * Math.pow(0.5, (f - f0) / Math.max(1, halfLife));

/** Eased dutch-angle roll (radians) that tilts in on 0 and relaxes out at 1. */
export const dutchRoll = (f: number, f0: number, f1: number, deg: number, ease = 14): number =>
  (deg * Math.PI / 180) * (glide((f - f0) / ease) - glide((f - f1) / ease));

/** Fast crash-zoom FOV: snaps from ov to ov*k over dur frames with overshoot. */
export const crashZoom = (f: number, f0: number, fov: number, k: number, dur = 6): number => {
  const s = springPush(f, f0, dur, 0.1);
  const target = (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k);
  return fov + (target - fov) * s;
};

/**
 * Push-in with a tiny pull-back anticipation before the move (reads as intent).
 * Returns 0..1 progress that dips slightly negative first.
 */
export const anticipatedPush = (f: number, f0: number, dur = 20, windup = 0.07): number => {
  const pre = 6;
  const wind = Math.sin(clamp01((f - (f0 - pre)) / pre) * Math.PI) * windup;
  const move = springPush(f, f0, dur, 0.06);
  return move - (f < f0 ? wind : 0);
};

/** Critically-damped chase of a moving look target so framing lags behind motion. */
export function dampedFollow(prev: V3, target: V3, dtSec: number, halfLifeSec = 0.18): V3 {
  const k = 1 - Math.pow(0.5, dtSec / Math.max(1e-3, halfLifeSec));
  return [prev[0] + (target[0] - prev[0]) * k, prev[1] + (target[1] - prev[1]) * k, prev[2] + (target[2] - prev[2]) * k];
}
