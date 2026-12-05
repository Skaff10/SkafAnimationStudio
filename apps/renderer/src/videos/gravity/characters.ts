// Reusable 2D cartoon characters for "What Happens If Gravity Disappears for 5 Seconds?"
// Built in the 600 x 1000 design space (soles at y = 975, chin at y ~ 420) using bridge/toon.ts
// craft: superellipse heads, thick-thin plum ink outlines, painted shadow crescents, deadpan lidded eyes.
import {
  Pen,
  Blob,
  blobPts,
  headBlob,
  thickAngle,
  INK,
  SKIN,
  mul,
  shade,
  mix,
} from "../bridge/toon";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.7];

const rad = (d: number) => (d * Math.PI) / 180;
const DEF_LIGHT = rad(-120);

const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] => {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};

const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];

const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([
      s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
      s * s * a[1] + 2 * s * t * c[1] + t * t * b[1],
    ]);
  }
  return out;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 6): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [
    [x1 - r, y0 + r, -90],
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, 90],
    [x0 + r, y0 + r, 180],
  ] as const) {
    for (let i = 0; i <= n; i++) {
      pts.push([
        cx + r * Math.cos(rad(a + (90 * i) / n)),
        cy + r * Math.sin(rad(a + (90 * i) / n)),
      ]);
    }
  }
  return pts;
};

const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  p.poly(
    [
      [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2],
      [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2],
      [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2],
      [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2],
    ],
    col,
    0
  );
  p.dot(a[0], a[1], wa / 2, col);
  p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- shared face drawing ----------------
export type CharExpr =
  | "deadpan"
  | "suspicious"
  | "shock"
  | "nervous"
  | "oh"
  | "dazed"
  | "cheerful"
  | "grin"
  | "talking"
  | "panic";

type EyeKind = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "shock" | "shockHalf" | "spiral";
export type MouthKind = "dash" | "frown" | "smile" | "smileWide" | "grin" | "o" | "O" | "wave" | "teeth";

const FACE_SPEC: Record<CharExpr, { eye: EyeKind; brow: [number, number]; mouth: MouthKind }> = {
  deadpan: { eye: "lid", brow: [0, -1], mouth: "dash" },
  suspicious: { eye: "slit", brow: [3.5, -2.5], mouth: "frown" },
  shock: { eye: "shock", brow: [-7, -6], mouth: "O" },
  nervous: { eye: "small", brow: [-3, 2], mouth: "wave" },
  oh: { eye: "lid", brow: [-3, -1], mouth: "o" },
  dazed: { eye: "spiral", brow: [-3, 2], mouth: "wave" },
  cheerful: { eye: "dot", brow: [-1.5, -2], mouth: "smileWide" },
  grin: { eye: "happy", brow: [-3, -3], mouth: "grin" },
  talking: { eye: "dot", brow: [-2, -2], mouth: "grin" },
  panic: { eye: "shock", brow: [-7, -5], mouth: "teeth" },
};

const applyLid = (k: EyeKind, lid: number): EyeKind => {
  if (lid >= 1 && k !== "happy" && k !== "spiral") return "dash";
  if (lid > 0) {
    if (k === "dot" || k === "small") return "lid";
    if (k === "lid") return "slit";
    if (k === "shock") return "shockHalf";
  }
  return k;
};

const drawEye = (
  p: Pen,
  kind: EyeKind,
  x: number,
  ey: number,
  u: number,
  side: number,
  look: number,
  skin: string
) => {
  const lx = x + look * 3.2 * u;
  const lw = 3.8 * u;
  switch (kind) {
    case "dot":
      p.ell(lx, ey, 4.0 * u, 5.6 * u, INK, 0);
      break;
    case "small":
      p.ell(lx, ey, 3.0 * u, 4.4 * u, INK, 0);
      break;
    case "lid":
      p.ell(lx, ey - u, 7.2 * u, 6.0 * u, INK, 0, 0, 180);
      p.stroke([[x - 9.2 * u, ey - u], [x + 9.2 * u, ey - u]], lw);
      break;
    case "slit":
      p.ell(lx, ey, 7.2 * u, 2.8 * u, INK, 0, 0, 180);
      p.stroke([[x - 9.2 * u, ey], [x + 9.2 * u, ey]], lw);
      break;
    case "happy":
      p.arc(x, ey + 3 * u, 8.2 * u, 6 * u, 200, 340, lw);
      break;
    case "dash":
      p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw);
      break;
    case "shock":
    case "shockHalf":
      p.ell(x, ey, 11.2 * u, 11.2 * u, WHITE, 2.8 * u);
      p.dot(lx - side * 1.2 * u, ey + 1.2 * u, 3.2 * u);
      if (kind === "shockHalf") {
        p.ell(x, ey, 11.2 * u, 11.2 * u, skin, 0, 180, 360);
        p.stroke([[x - 11.2 * u, ey], [x + 11.2 * u, ey]], 2.8 * u);
      }
      break;
    case "spiral": {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) {
        s.push([x + Math.cos(t * 0.9) * t * 0.56 * u, ey + Math.sin(t * 0.9) * t * 0.56 * u]);
      }
      p.stroke(s, 2.5 * u);
      break;
    }
  }
};

const drawDMouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH_DARK, 0, 0, 180);
  p.clip(
    [[mx - rx, y], [mx + rx, y], [mx + rx, y + 3.2 * u], [mx - rx, y + 3.2 * u]],
    () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180)
  );
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const drawMouth = (p: Pen, kind: MouthKind, mx: number, my: number, u: number) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash":
      p.stroke([[mx - 5.8 * u, my], [mx + 5.8 * u, my - 0.8 * u]], mw);
      break;
    case "frown":
      p.arc(mx, my + 3.5 * u, 7.0 * u, 3.6 * u, 200, 340, mw);
      break;
    case "smile":
      p.arc(mx, my - 3 * u, 8.5 * u, 4.5 * u, 20, 160, mw);
      break;
    case "smileWide":
      p.arc(mx, my - 4 * u, 11.5 * u, 6.2 * u, 15, 165, mw);
      break;
    case "grin":
      drawDMouth(p, mx, my - u, 12.5 * u, 8.2 * u, u, true);
      break;
    case "o":
      p.ell(mx + 2 * u, my + u, 4.2 * u, 4.8 * u, MOUTH_DARK, 2.8 * u);
      break;
    case "O":
      p.ell(mx, my + 2 * u, 9.2 * u, 11.2 * u, MOUTH_DARK, 3.2 * u);
      break;
    case "wave": {
      const s: P2[] = [];
      for (let i = 0; i <= 12; i++) {
        s.push([mx - 9.5 * u + i * 1.58 * u, my + 1.6 * u * Math.sin(i * 1.3)]);
      }
      p.stroke(s, 3.1 * u);
      break;
    }
    case "teeth":
      p.poly(
        [[mx - 12.5 * u, my - 4.2 * u], [mx + 12.5 * u, my - 4.2 * u], [mx + 11.5 * u, my + 4.2 * u], [mx - 11.5 * u, my + 4.2 * u]],
        WHITE,
        3 * u
      );
      for (const j of [-1, 0, 1]) {
        p.stroke([[mx + j * 6 * u, my - 4.2 * u], [mx + j * 6 * u, my + 4.2 * u]], 1.6 * u);
      }
      break;
  }
};

const drawFace = (
  p: Pen,
  cx: number,
  cy: number,
  W: number,
  expr: CharExpr,
  facing: number,
  look: number,
  lid: number,
  hatOffset: number,
  skin: string,
  sweat: boolean,
  mouthOverride?: MouthKind
) => {
  const u = W / 100;
  const F = FACE_SPEC[expr];
  const fx = cx + 7 * u * facing;
  const ex = (F.eye === "shock" ? 12 : 13) * u;
  const ey = cy;
  const kind = applyLid(F.eye, lid);

  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    drawEye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow;
    const by = ey - (20 - hatOffset) * u;
    if (kind === "shock" || kind === "shockHalf") {
      p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4.2 * u);
    } else {
      taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5.2 * u, 2.5 * u);
    }
  }
  const mx = cx + 8 * u * facing;
  const my = cy + 20 * u;
  drawMouth(p, mouthOverride ?? F.mouth, mx, my, u);

  if (sweat || expr === "nervous" || expr === "panic") {
    const sx = cx + 38 * u * (facing || 1);
    const sy = cy - 22 * u;
    p.poly(
      [
        [sx, sy - 8 * u],
        [sx + 4.5 * u, sy + 2 * u],
        [sx + 2.8 * u, sy + 6 * u],
        [sx - 2.8 * u, sy + 6 * u],
        [sx - 4.5 * u, sy + 2 * u],
      ],
      "#8cd3ff",
      2.2 * u
    );
  }
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  p.stroke([a, b], w + 3.5, INK);
  p.stroke([a, b], w, col);
};

const drawHandMug = (p: Pen, hx: number, hy: number, u: number) => {
  // Ceramic white mug with teal stripe
  p.arc(hx + 10 * u, hy - 4 * u, 6 * u, 7 * u, -80, 90, 3.2 * u, INK);
  p.poly(
    rrect(hx - 10 * u, hy - 14 * u, hx + 10 * u, hy + 9 * u, 3 * u),
    "#f8f4ec",
    2.8 * u
  );
  p.band([[hx - 8.5 * u, hy - 2 * u], [hx + 8.5 * u, hy - 2 * u]], "#2a7f8e", 3.6 * u, 0);
  p.ell(hx, hy - 14 * u, 10 * u, 3.2 * u, "#4b2614", 2.4 * u);
  p.dot(hx - 5 * u, hy - 2 * u, 5.2 * u, INK);
};

// ============================================================================
// GARY — Unlucky Commuter (Teal sweater-vest, crimson tie, khaki pants)
// ============================================================================
export type GaryPose = "sit_sip" | "stand" | "float_shock" | "hang_deadpan" | "dazed_sit";

export interface GaryOpts {
  expr?: CharExpr;
  pose?: GaryPose;
  look?: number;
  blink?: number;
  facing?: -1 | 0 | 1;
  light?: number;
  holdMug?: boolean;
  sweat?: boolean;
  frizzed?: boolean;
  tilt?: number;
  headTilt?: number;
  mouthOverride?: MouthKind;
}

export const drawGary = (p: Pen, opts: GaryOpts = {}) => {
  const {
    expr = "deadpan",
    pose = "stand",
    look = 0,
    blink = 0,
    facing = 1,
    light = DEF_LIGHT,
    holdMug = pose === "sit_sip" || pose === "hang_deadpan" || pose === "dazed_sit",
    sweat = false,
    frizzed = pose === "dazed_sit",
    tilt = 0,
    headTilt = 0,
    mouthOverride,
  } = opts;

  const skin = "#ffe5ca";
  const hairCol = "#3c2b24";
  const vestCol = "#2a7f8e";
  const shirtCol = "#f7f4ec";
  const tieCol = "#c83737";
  const pantsCol = "#c5ae87";
  const shoeCol = "#3d291f";

  const H = headBlob(11, 118, facing);
  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const sole = 975;
  const thick = thickAngle(light);
  const ow = 5 * u;

  const isSeated = pose === "sit_sip" || pose === "dazed_sit";
  const torsoBot = isSeated ? sole - 0.22 * HH : sole - 1.4 * HH;
  const chin = torsoBot - 1.1 * HH;
  const hc = chin - H.b;
  const crown = hc - H.b;
  const hipY = torsoBot - 0.12 * HH;

  const legCol = mix(pantsCol, INK, 0.32);
  const armCol = mix(shirtCol, INK, 0.18);
  const legW = 5.8 * u;
  const footW = 7.5 * u;

  // ---- legs & feet ----
  p.rot = null;
  if (pose === "sit_sip") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY];
      const k: P2 = [300 + side * 38 * u, hipY + 0.16 * HH];
      const f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 13 * u, f[1] - 4 * u], footW, shoeCol);
    }
  } else if (pose === "dazed_sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 14 * u, hipY];
      const k: P2 = [300 + side * 48 * u, sole - 24 * u];
      const f: P2 = [300 + side * 66 * u, sole - 6 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0], f[1]], [f[0] + side * 10 * u, f[1] - 9 * u], footW, shoeCol);
    }
  } else if (pose === "float_shock") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 48 * u, hipY + 0.48 * HH], [300 - 72 * u, hipY + 0.7 * HH]],
      [[300 + 15 * u, hipY], [300 + 52 * u, hipY + 0.42 * HH], [300 + 78 * u, hipY + 0.2 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, shoeCol);
    });
  } else if (pose === "hang_deadpan") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 14 * u, hipY];
      const k: P2 = [300 + side * 18 * u, hipY + 0.65 * HH];
      const f: P2 = [300 + side * (16 + side * 2) * u, sole - 12 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + side * 10 * u, f[1] + 6 * u], footW, shoeCol);
    }
  } else {
    for (const side of [-1, 1]) {
      const hx = 300 + side * 15 * u;
      const fx = 300 + side * 20 * u;
      const fy = sole - 4 * u;
      p.stroke(curve([hx, hipY], [(hx + fx) / 2, (hipY + fy) / 2], [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, shoeCol);
    }
  }

  // ---- torso + arms ----
  p.rot = tilt ? [rad(tilt), 300, hipY] : null;
  const T: Blob = {
    a: ((0.8 / 2) * W) / 1.06,
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2,
    nBot: 2.6,
    egg: 0.12,
    asym: 0.04 * facing,
    rot: 0,
    noise: 0.006,
    seed: 18,
  };
  const tcx = 300 + 3 * u * facing;
  const tcy = torsoBot - T.b;
  const tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (pose === "float_shock") {
    for (const side of [-1, 1]) {
      arms.push({
        pts: [
          sh(side),
          [tcx + side * (1.2 * T.a + 12 * u), sh(side)[1] - 0.26 * HH],
          [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.72 * HH],
        ],
        front: false,
      });
    }
  } else if (pose === "sit_sip" || pose === "hang_deadpan" || pose === "dazed_sit") {
    // Left arm rests or steadies; right arm holds mug forward
    arms.push({
      pts: [sh(-1), [tcx - 1.15 * T.a - 6 * u, sh(-1)[1] + 0.42 * HH], [tcx - 1.1 * T.a - 8 * u, torsoBot - 0.02 * HH]],
      front: false,
    });
    const mugHand: P2 = pose === "sit_sip"
      ? [tcx + 0.9 * T.a + 24 * u, chin + 0.45 * HH]
      : [tcx + 1.05 * T.a + 22 * u, chin + 0.62 * HH];
    arms.push({
      pts: [sh(1), [tcx + 1.15 * T.a + 10 * u, sh(1)[1] + 0.48 * HH], mugHand],
      front: true,
    });
  } else {
    for (const side of [-1, 1]) {
      arms.push({
        pts: [sh(side), [tcx + side * (1.12 * T.a + 4 * u), sh(side)[1] + 0.48 * HH], [tcx + side * (1.1 * T.a + 5 * u), chin + 1.02 * HH]],
        front: side === 1 && holdMug,
      });
    }
  }

  const drawArm = (a: Arm) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u, INK);
  };
  for (const a of arms) if (!a.front) drawArm(a);

  // Sweater-vest torso + white collar + crimson tie
  p.gradFill(tp, vestCol, mul(vestCol, SH_CLOTH), light);
  p.clip(tp, () => {
    // V-neck white shirt triangle
    const nx = tcx + 5 * u * facing;
    const nyTop = chin - 0.05 * HH;
    p.poly(
      [[nx - 16 * u, nyTop], [nx + 16 * u, nyTop], [nx, nyTop + 0.36 * HH]],
      shirtCol,
      2.2 * u
    );
    // Loosened crimson tie
    p.poly(
      [
        [nx - 3.5 * u, nyTop + 0.08 * HH],
        [nx + 3.5 * u, nyTop + 0.08 * HH],
        [nx + 5.5 * u, nyTop + 0.56 * HH],
        [nx, nyTop + 0.66 * HH],
        [nx - 5.5 * u, nyTop + 0.56 * HH],
      ],
      tieCol,
      2.0 * u
    );
    // Knit hem band at bottom of vest
    p.band(
      [[tcx - 1.2 * T.a, torsoBot - 0.06 * HH], [tcx + 1.2 * T.a, torsoBot - 0.06 * HH]],
      shade(vestCol, 0.8),
      0.1 * HH,
      1.2 * u
    );
  });
  p.inkRing(tp, ow, thick);

  for (const a of arms) {
    if (a.front) {
      drawArm(a);
      if (holdMug) {
        drawHandMug(p, a.pts[2][0], a.pts[2][1], u);
      }
    }
  }

  // ---- head & hair ----
  const Ah = tilt + headTilt;
  const [cpx, cpy] = rotAbout([300, chin], rad(tilt), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  // Messy dark brown hair cap + cowlick
  const cut = crown + 0.34 * HH;
  const keep = (x: number, y: number) => y < cut || (x < 300 - 12 * u * facing && y < hc + 0.1 * H.b);
  const n = hp.length;
  const startIdx = Math.max(
    0,
    hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
  );
  const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
    .filter(([x, y]) => keep(x, y))
    .map(([x, y]) => [300 + (x - 300) * 1.04, hc + (y - hc) * 1.04] as P2);
  if (arc.length >= 3) {
    const [x0, y0] = arc[arc.length - 1];
    const [x1, y1] = arc[0];
    const spikes = frizzed ? 8 : 5;
    for (let i = 1; i < spikes; i++) {
      const t = i / spikes;
      arc.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (i % 2 ? (frizzed ? 9 : 5) * u : -2 * u)]);
    }
    p.shadedFill(arc, hairCol, mul(hairCol, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow * 0.85);
  }
  // Signature messy cowlick tuft on crown
  const tx = 300 - 6 * u * facing;
  const ty = crown - 2 * u;
  if (frizzed) {
    p.poly(
      [[tx - 16 * u, ty + 4 * u], [tx - 10 * u, ty - 22 * u], [tx + 2 * u, ty - 6 * u], [tx + 14 * u, ty - 24 * u], [tx + 16 * u, ty + 4 * u]],
      hairCol,
      ow * 0.75
    );
  } else {
    p.poly(
      [[tx - 10 * u, ty + 4 * u], [tx - 2 * u, ty - 16 * u], [tx + 12 * u, ty - 6 * u], [tx + 6 * u, ty + 6 * u]],
      hairCol,
      ow * 0.75
    );
  }

  drawFace(p, 300, hc, W, expr, facing, look, blink, 0, skin, sweat, mouthOverride);
  p.rot = null;
};

// ============================================================================
// BARISTA — Cheerful Skeptic (Mustard beanie, forest-green apron, cream shirt)
// ============================================================================
export type BaristaPose = "stand_serve" | "float_cheer" | "panic_float";

export interface BaristaOpts {
  expr?: CharExpr;
  pose?: BaristaPose;
  look?: number;
  blink?: number;
  facing?: -1 | 0 | 1;
  light?: number;
  holdTray?: boolean;
  sweat?: boolean;
  tilt?: number;
  headTilt?: number;
  mouthOverride?: MouthKind;
}

export const drawBarista = (p: Pen, opts: BaristaOpts = {}) => {
  const {
    expr = "cheerful",
    pose = "stand_serve",
    look = 0,
    blink = 0,
    facing = -1,
    light = DEF_LIGHT,
    holdTray = pose !== "panic_float",
    sweat = pose === "panic_float",
    tilt = 0,
    headTilt = 0,
    mouthOverride,
  } = opts;

  const skin = "#f2c598";
  const hairCol = "#4a3222";
  const beanieCol = "#e3a734";
  const shirtCol = "#f5eedc";
  const apronCol = "#2b6e4a";
  const pantsCol = "#39485e";
  const shoeCol = "#e8e2d5";

  const H = headBlob(23, 116, facing);
  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const sole = 975;
  const thick = thickAngle(light);
  const ow = 5 * u;

  const torsoBot = sole - 1.4 * HH;
  const chin = torsoBot - 1.1 * HH;
  const hc = chin - H.b;
  const crown = hc - H.b;
  const hipY = torsoBot - 0.12 * HH;

  const legCol = mix(pantsCol, INK, 0.35);
  const armCol = mix(shirtCol, INK, 0.16);
  const legW = 5.8 * u;
  const footW = 7.5 * u;

  // ---- legs & feet ----
  p.rot = null;
  if (pose === "float_cheer") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 14 * u, hipY];
      const k: P2 = [300 + side * 24 * u, hipY + 0.62 * HH];
      const f: P2 = [300 + side * 18 * u, sole - 22 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] + 5 * u], footW, shoeCol);
    }
  } else if (pose === "panic_float") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 44 * u, hipY + 0.45 * HH], [300 - 68 * u, hipY + 0.66 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.36 * HH], [300 + 74 * u, hipY + 0.15 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 5) * u], footW, shoeCol);
    });
  } else {
    for (const side of [-1, 1]) {
      const hx = 300 + side * 15 * u;
      const fx = 300 + side * 21 * u;
      const fy = sole - 4 * u;
      p.stroke(curve([hx, hipY], [(hx + fx) / 2, (hipY + fy) / 2], [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, shoeCol);
    }
  }

  // ---- torso + apron + arms ----
  p.rot = tilt ? [rad(tilt), 300, hipY] : null;
  const T: Blob = {
    a: ((0.84 / 2) * W) / 1.06,
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2,
    nBot: 2.6,
    egg: 0.14,
    asym: 0.04 * facing,
    rot: 0,
    noise: 0.006,
    seed: 31,
  };
  const tcx = 300 + 3 * u * facing;
  const tcy = torsoBot - T.b;
  const tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (pose === "panic_float") {
    for (const side of [-1, 1]) {
      arms.push({
        pts: [
          sh(side),
          [tcx + side * (1.22 * T.a + 14 * u), sh(side)[1] - 0.28 * HH],
          [tcx + side * (1.32 * T.a + 24 * u), sh(side)[1] - 0.72 * HH],
        ],
        front: false,
      });
    }
  } else {
    const s = facing || 1;
    // Free arm waves or rests on hip
    arms.push({
      pts: pose === "float_cheer"
        ? [sh(-s), [tcx - s * (1.18 * T.a + 10 * u), sh(-s)[1] - 0.18 * HH], [tcx - s * (1.26 * T.a + 18 * u), sh(-s)[1] - 0.56 * HH]]
        : [sh(-s), [tcx - s * (1.15 * T.a + 6 * u), sh(-s)[1] + 0.44 * HH], [tcx - s * (1.05 * T.a + 4 * u), torsoBot - 0.04 * HH]],
      front: false,
    });
    // Serving arm holds tray aloft
    const handPos: P2 = [tcx + s * (1.18 * T.a + 18 * u), chin + 0.22 * HH];
    arms.push({
      pts: [sh(s), [tcx + s * (1.22 * T.a + 12 * u), sh(s)[1] + 0.24 * HH], handPos],
      front: true,
    });
  }

  const drawArm = (a: Arm) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u, INK);
  };
  for (const a of arms) if (!a.front) drawArm(a);

  // Cream shirt base + forest green apron bib
  p.gradFill(tp, shirtCol, mul(shirtCol, SH_CLOTH), light);
  p.clip(tp, () => {
    const ax = tcx + 3 * u * facing;
    // Apron bib & skirt
    p.poly(
      [
        [ax - 0.56 * T.a, chin + 0.14 * HH],
        [ax + 0.56 * T.a, chin + 0.14 * HH],
        [ax + 0.85 * T.a, torsoBot + 0.08 * HH],
        [ax - 0.85 * T.a, torsoBot + 0.08 * HH],
      ],
      apronCol,
      2.4 * u
    );
    // Neck straps
    for (const s of [-1, 1]) {
      p.band([[ax + s * 0.42 * T.a, chin + 0.14 * HH], [ax + s * 0.38 * T.a, chin - 0.18 * HH]], apronCol, 4.2 * u, 1.4 * u);
    }
    // Waist tie
    p.band([[tcx - 1.2 * T.a, torsoBot - 0.34 * HH], [tcx + 1.2 * T.a, torsoBot - 0.34 * HH]], shade(apronCol, 0.8), 4.5 * u, 1.4 * u);
    // Apron pocket + pen
    p.poly(
      rrect(ax - 12 * u, torsoBot - 0.26 * HH, ax + 12 * u, torsoBot - 0.08 * HH, 3 * u),
      shade(apronCol, 1.08),
      1.8 * u
    );
    p.stroke([[ax + 5 * u, torsoBot - 0.28 * HH], [ax + 7 * u, torsoBot - 0.21 * HH]], 2.2 * u, "#e3a734");
  });
  p.inkRing(tp, ow, thick);

  for (const a of arms) {
    if (a.front) {
      drawArm(a);
      if (holdTray) {
        const [hx, hy] = a.pts[2];
        // Brushed silver serving tray + miniature cup
        p.poly(
          [[hx - 28 * u, hy - 7 * u], [hx + 28 * u, hy - 7 * u], [hx + 24 * u, hy - 1.5 * u], [hx - 24 * u, hy - 1.5 * u]],
          "#d0d6de",
          2.6 * u
        );
        p.poly(
          rrect(hx - 8 * u, hy - 20 * u, hx + 8 * u, hy - 7 * u, 2 * u),
          "#f8f4ec",
          2.2 * u
        );
        p.dot(hx, hy, 5.2 * u, INK);
      }
    }
  }

  // ---- head & mustard beanie ----
  const Ah = tilt + headTilt;
  const [cpx, cpy] = rotAbout([300, chin], rad(tilt), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  // Side hair tufts peeking from under beanie
  for (const side of [-1, 1]) {
    p.ell(300 + side * 42 * u, hc - 14 * u, 8 * u, 11 * u, hairCol, 2.2 * u);
  }

  // Mustard ribbed beanie (raised slightly so eyebrows stay cleanly below cuff)
  const cut = crown + 0.28 * HH;
  const keep = (x: number, y: number) => y < cut;
  const n = hp.length;
  const startIdx = Math.max(
    0,
    hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
  );
  const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
    .filter(([x, y]) => keep(x, y))
    .map(([x, y]) => [300 + (x - 300) * 1.07, hc + (y - hc) * 1.09 - 7 * u] as P2);
  if (arc.length >= 3) {
    p.shadedFill(arc, beanieCol, mul(beanieCol, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow * 0.88);
    // Folded ribbed cuff
    const cuffY = cut - 7 * u;
    p.poly(rrect(300 - 48 * u, cuffY - 8 * u, 300 + 48 * u, cuffY + 6 * u, 7 * u), shade(beanieCol, 0.94), ow * 0.8);
    for (let i = -3; i <= 3; i++) {
      p.stroke([[300 + i * 11 * u, cuffY - 6 * u], [300 + i * 11 * u, cuffY + 4 * u]], 1.8 * u, shade(beanieCol, 0.7));
    }
  }

  drawFace(p, 300, hc, W, expr, facing, look, blink, 0, skin, sweat, mouthOverride);
  p.rot = null;
};

/** 2D ear-pop radiating squiggle lines on a 300x300 canvas; u in 0..1 */
export const fxEarPop = (p: Pen, u: number) => {
  const cx = 150, cy = 150;
  for (let i = -1; i <= 1; i++) {
    const a = rad(i * 28);
    const r0 = 28 + 38 * u;
    const r1 = r0 + 36;
    p.stroke(
      [
        [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0],
        [cx + Math.cos(a + 0.12) * ((r0 + r1) * 0.5), cy + Math.sin(a + 0.12) * ((r0 + r1) * 0.5)],
        [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1],
      ],
      9,
      "#ffe373"
    );
  }
};
