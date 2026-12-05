import { Pen, INK, mix, shade } from "./rendering";

type P2 = [number, number];

/**
 * P1 hand & limb craft: replaces the old "single stroke + skin dot" arm with
 * a tapered, ink-outlined sleeve (shoulder -> elbow -> wrist), elbow crease,
 * ribbed cuff and a real articulated hand (palm, 4 fingers, thumb).
 */
export type HandShape =
  | "relaxed" // soft natural curl (default idle)
  | "open" // fingers lightly spread, palm out
  | "spread" // wide splayed fingers (wave / panic / shock)
  | "fist" // closed fist with knuckles + wrapped thumb
  | "point" // index extended, rest folded
  | "grip" // loosely closed around an object / mug / rail
  | "pinch" // thumb + index meeting (precise gesture)
  | "flat"; // fingers together, blade hand (presenting / chop)

interface FingerSpec {
  lat: number; // lateral base offset (units, + = thumb side)
  len: number;
  ang: number; // spread angle (deg, + toward thumb)
  curl: number; // distal bend (deg, + toward thumb side)
  fold?: boolean; // folded into palm (drawn as knuckle only)
}

const FINGER_BASE_LAT = [3.7, 1.25, -1.3, -3.8];
const FINGER_LEN = [6.2, 7.0, 6.3, 4.8];

const mk = (angs: number[], curls: number[], lenK = 1, fold: boolean[] = [false, false, false, false]): FingerSpec[] =>
  FINGER_BASE_LAT.map((lat, i) => ({
    lat,
    len: FINGER_LEN[i] * lenK,
    ang: angs[i],
    curl: curls[i],
    fold: fold[i],
  }));

interface HandSpec {
  fingers: FingerSpec[];
  thumb: { ang: number; len: number; curl: number; baseA: number };
  palmK: number;
}

const HAND_SPECS: Record<HandShape, HandSpec> = {
  relaxed: {
    fingers: mk([7, 2, -3, -9], [26, 32, 38, 46], 0.92),
    thumb: { ang: 28, len: 5.6, curl: 14, baseA: 3.4 },
    palmK: 1,
  },
  open: {
    fingers: mk([12, 4, -5, -14], [6, 4, 6, 10], 1),
    thumb: { ang: 52, len: 6.2, curl: 10, baseA: 3.2 },
    palmK: 1,
  },
  spread: {
    fingers: mk([22, 8, -9, -25], [8, 4, 8, 14], 1.04),
    thumb: { ang: 70, len: 6.6, curl: 8, baseA: 3.0 },
    palmK: 1,
  },
  flat: {
    fingers: mk([2, 0, -1, -3], [4, 3, 4, 6], 1),
    thumb: { ang: 20, len: 5.4, curl: 6, baseA: 3.4 },
    palmK: 1,
  },
  fist: {
    fingers: mk([0, 0, 0, 0], [0, 0, 0, 0], 0.5, [true, true, true, true]),
    thumb: { ang: -62, len: 5.4, curl: -35, baseA: 3.6 },
    palmK: 1.14,
  },
  grip: {
    fingers: mk([2, 0, -2, -4], [78, 82, 86, 92], 0.7),
    thumb: { ang: 12, len: 5.2, curl: 55, baseA: 3.6 },
    palmK: 1.1,
  },
  point: {
    fingers: [
      { lat: 3.7, len: 8.6, ang: 2, curl: 4 },
      { lat: 1.25, len: 3.5, ang: 0, curl: 0, fold: true },
      { lat: -1.3, len: 3.5, ang: 0, curl: 0, fold: true },
      { lat: -3.8, len: 3.5, ang: 0, curl: 0, fold: true },
    ],
    thumb: { ang: 48, len: 5.8, curl: 20, baseA: 3.4 },
    palmK: 1.04,
  },
  pinch: {
    fingers: [
      { lat: 3.7, len: 6.6, ang: -4, curl: 40 },
      { lat: 1.25, len: 6.4, ang: -2, curl: 46, fold: false },
      { lat: -1.3, len: 4.2, ang: 0, curl: 0, fold: true },
      { lat: -3.8, len: 3.8, ang: 0, curl: 0, fold: true },
    ],
    thumb: { ang: 4, len: 6.0, curl: 42, baseA: 3.4 },
    palmK: 1.02,
  },
};

/** cartoon hands read bigger at 9:16 distances */
const HS = 1.22;
const rad = (d: number) => (d * Math.PI) / 180;

export interface DrawArmLimbOpts {
  /** pixels per head-width unit (`u` in the cast drawers) */
  u: number;
  /** nominal limb width in units */
  limbW: number;
  sleeve: string;
  skin: string;
  /** +1 = character's right arm on screen-right, -1 = left. Decides thumb side. */
  side: 1 | -1;
  hand?: HandShape;
  /** extra wrist bend in degrees (positive = hand lags / curls toward thumb side). */
  wristBend?: number;
  /** -1..1 finger flutter, adds life to open / wave hands. */
  flutter?: number;
  /** rolled/short sleeve: cuff sits higher, exposing forearm skin */
  shortSleeve?: boolean;
  cuff?: string;
}

const quad = (a: P2, k: P2, b: P2, n: number): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = 1 - t;
    out.push([
      s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
      s * s * a[1] + 2 * s * t * c[1] + t * t * b[1],
    ]);
  }
  return out;
};

const norm = (x: number, y: number): P2 => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

/** Offset polyline into a closed variable-width ribbon polygon. */
function ribbon(spine: P2[], widthAt: (t: number) => number, from = 0, to = 1): P2[] {
  const n = spine.length;
  const left: P2[] = [];
  const right: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    if (t < from - 1e-6 || t > to + 1e-6) continue;
    const a = spine[Math.max(0, i - 1)];
    const b = spine[Math.min(n - 1, i + 1)];
    const [dx, dy] = norm(b[0] - a[0], b[1] - a[1]);
    const w = widthAt(t) / 2;
    left.push([spine[i][0] - dy * w, spine[i][1] + dx * w]);
    right.push([spine[i][0] + dy * w, spine[i][1] - dx * w]);
  }
  return [...left, ...right.reverse()];
}

/** Draw an articulated hand at `wrist` pointing along unit vector `d`. */
export function drawHand(
  p: Pen,
  wrist: P2,
  d: P2,
  shape: HandShape,
  o: { u: number; skin: string; side: 1 | -1; flutter?: number }
): void {
  const { u, skin, side } = o;
  const spec = HAND_SPECS[shape];
  const fl = o.flutter ?? 0;
  // thumb-side normal
  const nt: P2 = [-d[1] * side, d[0] * side];
  const at = (a: number, l: number): P2 => [wrist[0] + d[0] * a * u + nt[0] * l * u, wrist[1] + d[1] * a * u + nt[1] * l * u];
  const dirOf = (deg: number): P2 => {
    const r = rad(deg);
    return [d[0] * Math.cos(r) + nt[0] * Math.sin(r), d[1] * Math.cos(r) + nt[1] * Math.sin(r)];
  };
  const crease = mix(skin, INK, 0.42);
  const fingerW = 3.1 * u;
  const olW = 1.5 * u;

  // finger geometry
  const palmA = 5.4 * spec.palmK;
  const palmL = 5.0 * spec.palmK;
  const baseAlong = palmA * 1.62;
  type Seg = { pts: P2[]; w: number };
  const segs: Seg[] = [];
  const knuckles: P2[] = [];
  spec.fingers.forEach((f, i) => {
    const base = at(baseAlong - (f.fold ? 1.5 : 0.4), f.lat * (f.fold ? 1.02 : 1));
    if (f.fold) {
      knuckles.push(base);
      return;
    }
    const jiggle = fl * (4 + i * 1.6) * (i % 2 === 0 ? 1 : -1);
    const a0 = f.ang + jiggle * 0.6;
    const a1 = a0 + f.curl * 0.5 + jiggle;
    const a2 = a1 + f.curl * 0.55 + jiggle * 0.7;
    const d0 = dirOf(a0);
    const d1 = dirOf(a1);
    const d2 = dirOf(a2);
    const p1: P2 = [base[0] + d0[0] * f.len * 0.5 * u, base[1] + d0[1] * f.len * 0.5 * u];
    const p2: P2 = [p1[0] + d1[0] * f.len * 0.32 * u, p1[1] + d1[1] * f.len * 0.32 * u];
    const p3: P2 = [p2[0] + d2[0] * f.len * 0.2 * u, p2[1] + d2[1] * f.len * 0.2 * u];
    segs.push({ pts: [base, p1, p2, p3], w: fingerW * (i === 3 ? 0.86 : 1) });
  });

  // thumb
  const tb = at(spec.thumb.baseA, palmL * 0.82);
  const tA = spec.thumb.ang + fl * 6;
  const t0 = dirOf(tA);
  const t1 = dirOf(tA + spec.thumb.curl);
  const tm: P2 = [tb[0] + t0[0] * spec.thumb.len * 0.58 * u, tb[1] + t0[1] * spec.thumb.len * 0.58 * u];
  const tt: P2 = [tm[0] + t1[0] * spec.thumb.len * 0.5 * u, tm[1] + t1[1] * spec.thumb.len * 0.5 * u];
  const wrapped = shape === "fist" || shape === "grip";
  const thumbSeg: Seg = { pts: [tb, tm, tt], w: fingerW * 1.18 };

  // palm outline (slightly tapered toward the wrist)
  const palmPts: P2[] = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    const ca = Math.cos(th);
    const sa = Math.sin(th);
    const taper = 1 - 0.14 * Math.max(0, -ca);
    palmPts.push(at(palmA + ca * palmA * 0.98, sa * palmL * taper));
  }

  // 1) ink under-pass for digits
  const all = wrapped ? segs : [...segs, thumbSeg];
  for (const s of all) p.stroke(s.pts, s.w + 2 * olW, INK);
  // 2) palm with ink rim
  p.poly(palmPts, skin, 1.7 * u);
  // 3) skin digits over rim seams
  for (const s of all) p.stroke(s.pts, s.w, skin);
  // 4) seam patch so digits merge cleanly with the palm
  p.poly(
    palmPts.map((q) => [wrist[0] + (q[0] - wrist[0]) * 0.86 + d[0] * u * 0.9, wrist[1] + (q[1] - wrist[1]) * 0.86 + d[1] * u * 0.9] as P2),
    skin,
    0
  );

  // knuckle bumps + finger-fold creases for closed shapes
  for (const k of knuckles) {
    p.dot(k[0], k[1], 2.5 * u, INK);
    p.dot(k[0], k[1], 1.75 * u, skin);
  }
  if (shape === "fist" || shape === "grip") {
    for (let i = 0; i < 4; i++) {
      const lat = FINGER_BASE_LAT[i];
      const kb = at(baseAlong - 0.3, lat);
      const ke = at(baseAlong - 4.6, lat * 0.95);
      p.stroke([kb, ke], 1.15 * u, crease);
      if (shape === "fist") {
        p.dot(kb[0], kb[1], 2.4 * u, INK);
        p.dot(kb[0], kb[1], 1.7 * u, skin);
      }
    }
  }
  if (wrapped) {
    // thumb wraps across the curled fingers (drawn on top)
    p.stroke(thumbSeg.pts, thumbSeg.w + 2 * olW, INK);
    p.stroke(thumbSeg.pts, thumbSeg.w, skin);
  } else {
    // thumb web crease
    const wa = at(4.2, palmL * 0.55);
    const wb = at(6.8, palmL * 0.3);
    p.stroke([wa, wb], 0.9 * u, crease);
  }
  if (shape === "point") {
    const k = at(baseAlong + 1.8, -0.2);
    p.stroke([at(baseAlong - 3.5, -4), k], 0.9 * u, crease);
  }
}

/**
 * Draw one full arm: tapered outlined sleeve, elbow crease, cuff + real hand.
 * `pts` = [shoulder, elbow, wrist/hand centre].
 */
export function drawArmLimb(p: Pen, pts: [P2, P2, P2], o: DrawArmLimbOpts): void {
  const { u, limbW, sleeve, skin, side } = o;
  const [S, E, W0] = pts;
  const w = limbW * u;
  // pts[2] is the palm centre; the sleeve ends at the wrist just behind it
  const fd = norm(W0[0] - E[0], W0[1] - E[1]);
  const W: P2 = [W0[0] - fd[0] * 5.2 * HS * u, W0[1] - fd[1] * 5.2 * HS * u];
  const spine = quad(S, E, W, 16);
  const cuffT = o.shortSleeve ? 0.58 : 0.9;

  // sleeve ribbon: shoulder cap -> elbow bulge -> narrower forearm
  const widthAt = (t: number) => {
    const shoulder = 1.16 - 0.2 * Math.min(1, t / 0.45);
    const elbow = 0.07 * Math.exp(-Math.pow((t - 0.5) / 0.1, 2));
    const fore = 0.8 + 0.2 * (1 - Math.min(1, Math.max(0, (t - 0.5) / 0.5)));
    return w * (t < 0.5 ? shoulder + elbow : fore + elbow);
  };

  // exposed forearm (short sleeves)
  if (o.shortSleeve) {
    p.poly(ribbon(spine, (t) => widthAt(t) * 0.92, cuffT - 0.04, 1), skin, 1.6 * u);
  }
  p.poly(ribbon(spine, widthAt, 0, o.shortSleeve ? cuffT : 1), sleeve, 1.8 * u);

  // inner shading strip along the sleeve for volume
  const sh = shade(sleeve, 0.78);
  const half = ribbon(spine, (t) => widthAt(t) * 0.32, 0.04, o.shortSleeve ? cuffT - 0.04 : 0.94);
  p.poly(half, sh, 0);

  // elbow crease on the bend side
  const bendCross = (E[0] - S[0]) * (W[1] - E[1]) - (E[1] - S[1]) * (W[0] - E[0]);
  const bendAmt = Math.min(1, Math.abs(bendCross) / (w * w * 12));
  if (bendAmt > 0.12) {
    const e0 = spine[8];
    const a = spine[7];
    const b = spine[9];
    const [tx, ty] = norm(b[0] - a[0], b[1] - a[1]);
    const nx = -ty * Math.sign(bendCross);
    const ny = tx * Math.sign(bendCross);
    const c0: P2 = [e0[0] + nx * w * 0.1 - tx * w * 0.2, e0[1] + ny * w * 0.1 - ty * w * 0.2];
    const c1: P2 = [e0[0] + nx * w * 0.38 + tx * w * 0.04, e0[1] + ny * w * 0.38 + ty * w * 0.04];
    p.stroke([c0, c1], 1.3 * u, shade(sleeve, 0.58));
  }

  // cuff band at wrist
  const iw = Math.floor(cuffT * 16);
  const wi = spine[Math.min(16, iw)];
  const wj = spine[Math.min(16, iw + 1)];
  const [cx, cy] = norm(wj[0] - wi[0], wj[1] - wi[1]);
  const wristW = widthAt(1) * 1.06;
  const endPt = o.shortSleeve ? wi : spine[15];
  const endPt2 = o.shortSleeve ? wj : spine[16];
  const [ex, ey] = norm(endPt2[0] - endPt[0], endPt2[1] - endPt[1]);
  void cx;
  void cy;
  const cw = (o.shortSleeve ? widthAt(cuffT) : wristW) * 0.6;
  const cuffCol = o.cuff ?? shade(sleeve, 0.84);
  const band = (centre: P2, tx: number, ty: number): P2[] => {
    const nx = -ty;
    const ny = tx;
    const l = 1.9 * u;
    return [
      [centre[0] - tx * l + nx * cw, centre[1] - ty * l + ny * cw],
      [centre[0] + tx * l + nx * cw, centre[1] + ty * l + ny * cw],
      [centre[0] + tx * l - nx * cw, centre[1] + ty * l - ny * cw],
      [centre[0] - tx * l - nx * cw, centre[1] - ty * l - ny * cw],
    ];
  };
  p.poly(band(endPt, ex, ey), cuffCol, 1.5 * u);

  // hand
  const lastA = spine[14];
  const lastB = spine[16];
  let d = norm(lastB[0] - lastA[0], lastB[1] - lastA[1]);
  const wb = rad((o.wristBend ?? 0) * side * -1);
  d = [d[0] * Math.cos(wb) - d[1] * Math.sin(wb), d[0] * Math.sin(wb) + d[1] * Math.cos(wb)];
  drawHand(p, [W[0] + d[0] * u * 0.5, W[1] + d[1] * u * 0.5], d, o.hand ?? "relaxed", {
    u: u * HS,
    skin,
    side,
    flutter: o.flutter,
  });
}
