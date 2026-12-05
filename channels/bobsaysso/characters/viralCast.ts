// Viral-reference cast: the "white egg head + ink stick limbs" character style
// measured from research/viral-video-analysis/contact_sheets/.
//
// Style contract (measured at 720x1280 reference frames):
//  - cream-white egg head, ~1.3x taller than wide, flat-ish crown, tapered chin
//  - thin warm-black ink contour (~3.5% of head width), thicker away from the light
//  - tiny almond eyes, thin floating brows, small mouth; no nose
//  - no neck: head sits directly on a long tunic/robe torso
//  - ink-stick arms with white mitten hands; short ink-stick legs below the hem
//  - one costume silhouette per character (hat + tunic colour) readable in 0.2 s
//
// Drawn with the Bridge Pen craft (shadedFill + inkRing) so the cards receive
// scene tint/rim light and ground shadows through StudioCastStage.

import {
  Pen,
  INK,
  mul,
  shade,
  mix,
  blobPts,
  thickAngle,
  type Blob,
} from "../../../apps/renderer/src/studio";

type P2 = [number, number];
type C3 = [number, number, number];

const MOUTH_DARK = "#4b2026";
const TONGUE = "#e2777e";
const TEETH = "#fffaf2";
const WHITE = "#fffdf8";
const SKIN = WHITE;
const SH_SKIN: C3 = [0.94, 0.91, 0.9];
const SH_CLOTH: C3 = [0.78, 0.76, 0.84];
const HAIR = "#2c2422";

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const curve = (a: P2, k: P2, b: P2, n = 12): P2[] => {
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

/** Smooth open spline through control points (Catmull-Rom, duplicated end points). */
const smoothPts = (pts: P2[], n = 8): P2[] => {
  if (pts.length < 3) return pts.slice();
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const out: P2[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

const mirrorPts = (pts: P2[], cx: number): P2[] => pts.map(([x, y]) => [2 * cx - x, y] as P2);

const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);

export type ViralHat =
  | "none"
  | "crown"
  | "helmet"
  | "tophat"
  | "bowler"
  | "cowboy"
  | "hardhat"
  | "chef"
  | "topknot"
  | "emperor"
  | "general"
  | "cap";

export type ViralExpr =
  | "neutral"
  | "deadpan"
  | "smile"
  | "grin"
  | "laugh"
  | "shock"
  | "stern"
  | "worried"
  | "smug"
  | "talking"
  | "closed";

export type ViralPose = "stand" | "point" | "hold" | "wave" | "think" | "shrug" | "walk";

export interface ViralArmPose {
  elbow?: P2;
  hand?: P2;
  /** Degrees from straight down (0 = down, 90 = horizontal out, 150 = raised up). */
  angle?: number;
  /** Elbow bend in degrees. */
  bend?: number;
  front?: boolean;
}

export type ViralReaction =
  | "none"
  | "sweat"
  | "anger"
  | "shockLines"
  | "question"
  | "sparkle"
  | "zzz"
  | "idea";

export interface ViralOutfit {
  /** Tunic / shirt / robe colour. */
  top: string;
  /** Head + hand fill (default cream white; reference also uses warm brown skin tones). */
  skin?: string;
  /** Trim colour: collar, belt, cuffs, hat band. */
  trim?: string;
  pants?: string;
  shoes?: string;
  hat?: ViralHat;
  hatColor?: string;
  /** Long cape behind the torso. */
  cape?: string;
  /** Apron panel over the tunic. */
  apron?: string;
  /** Waistcoat panel (swindler, noble). */
  waistcoat?: string;
  /** Polka dots on the waistcoat. */
  spots?: boolean;
  /** Horizontal armour lames + pauldrons. */
  armor?: boolean;
  /** Belt / sash across the torso. */
  belt?: string;
  /** Small V collar. */
  collar?: string;
  /** 2-3 buttons down the chest. */
  buttons?: string;
  moustache?: "none" | "thin" | "handlebar";
  glasses?: boolean;
  /** Short ink fringe under hats. */
  fringe?: boolean;
  /** Sideburn tufts. */
  hair?: string;
}

export interface ViralOpts {
  view?: "front" | "side";
  pose?: ViralPose;
  expr?: ViralExpr;
  mouthOverride?: "closed" | "mid" | "open" | "o";
  phase?: number;
  blink?: boolean | number;
  look?: number;
  /** Continuous body lean in degrees. */
  lean?: number;
  headTilt?: number;
  hatTilt?: number;
  squash?: number;
  bounce?: number;
  armL?: ViralArmPose;
  armR?: ViralArmPose;
  reaction?: ViralReaction;
  reactionPhase?: number;
  facing?: -1 | 0 | 1;
  light?: number;
  seed?: number;
}

type EyeK = "dot" | "lid" | "happy" | "wide" | "shock" | "slash" | "side";
type MouthK = "line" | "smile" | "smirk" | "frown" | "grin" | "laugh" | "o";

const FACE: Record<ViralExpr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["dot", "dot"], brow: [0, 0], mouth: "line" },
  deadpan: { eye: ["lid", "lid"], brow: [2, 1], mouth: "line" },
  smile: { eye: ["dot", "dot"], brow: [-2, -2], mouth: "smile" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["happy", "happy"], brow: [-4, -4], mouth: "laugh" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "o" },
  stern: { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" },
  worried: { eye: ["wide", "wide"], brow: [-4, 3], mouth: "frown" },
  smug: { eye: ["side", "side"], brow: [2, -3], mouth: "smirk" },
  talking: { eye: ["dot", "dot"], brow: [-1, -2], mouth: "grin" },
  closed: { eye: ["happy", "happy"], brow: [-2, -2], mouth: "smile" },
};

// ---- measured proportions (600 x 1000 design space, sole at 975) ----
const SOLE = 975;
const HA = 82; // head half width
const HB = 104; // head half height (1.27 : 1)
const U = (2 * HA) / 100; // 1 drawing unit = 1 % of head width

const headShape = (seed: number, facing: number, squash: number): Blob => ({
  a: HA * (1 + squash * 0.32),
  b: HB * (1 - squash * 0.4),
  nTop: 2.35,
  nBot: 2.12,
  egg: -0.085,
  asym: 0.025 * facing,
  rot: 0,
  noise: 0.0035,
  seed,
});

const drawEye = (
  p: Pen,
  kind: EyeK,
  x: number,
  y: number,
  u: number,
  side: number,
  look: number,
  skin: string
) => {
  const lx = x + look * 3.2 * u;
  switch (kind) {
    case "dot":
      p.ell(lx, y, 4.6 * u, 6.2 * u, INK, 0);
      break;
    case "lid":
      p.ell(lx, y + 0.6 * u, 4.7 * u, 4.8 * u, INK, 0);
      p.stroke([[x - 6.2 * u, y - 3.6 * u], [x + 6.2 * u, y - 2.8 * u]], 2.4 * u);
      break;
    case "side":
      p.ell(lx, y + 0.8 * u, 4.8 * u, 3.6 * u, INK, 0);
      p.stroke([[x - 6.6 * u, y - 2.6 * u], [x + 6.6 * u, y - 3 * u]], 2.6 * u);
      break;
    case "happy":
      p.arc(x, y + 2.4 * u, 6.8 * u, 4.8 * u, 200, 340, 3.7 * u);
      break;
    case "wide":
      p.ell(x, y, 7.2 * u, 7.8 * u, WHITE, 2.2 * u);
      p.dot(lx - side * 0.6 * u, y + 0.6 * u, 3 * u);
      break;
    case "shock":
      p.ell(x, y, 8.6 * u, 9.2 * u, WHITE, 2.3 * u);
      p.dot(lx - side * 0.8 * u, y + 0.8 * u, 3.4 * u);
      break;
    case "slash":
      p.stroke([[x - 6.4 * u, y], [x + 6.4 * u, y]], 3.2 * u);
      break;
  }
};

const drawBrow = (p: Pen, x: number, y: number, inner: number, outer: number, side: number, u: number) => {
  const xi = x - side * 7 * u;
  const xo = x + side * 8.6 * u;
  const pts = curve([xi, y + inner * u], [x, y - 3.6 * u + (inner + outer) * 0.5 * u], [xo, y + outer * u]);
  p.stroke(pts, 3.9 * u, INK);
};

const drawOpenMouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH_DARK, 0, 0, 180);
  p.clip(
    [[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]],
    () => p.ell(mx, y, rx, ry, TEETH, 0, 0, 180)
  );
  if (tongue) p.ell(mx + 1.5 * u, y + 0.62 * ry, 0.38 * rx, 0.3 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 2.8 * u, 0, 180);
};

const drawMouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const w = 3.6 * u;
  switch (kind) {
    case "line":
      p.stroke([[mx - 5.2 * u * k, my], [mx + 5.2 * u * k, my - 0.4 * u]], w);
      break;
    case "smile":
      p.arc(mx, my - 2.6 * u, 7 * u * k, 3.6 * u, 20, 160, w);
      break;
    case "smirk":
      p.arc(mx + 1.4 * u, my - 2 * u, 6.2 * u * k, 3.2 * u, 15, 135, w);
      break;
    case "frown":
      p.arc(mx, my + 2.4 * u, 5.8 * u * k, 2.9 * u, 200, 340, w);
      break;
    case "grin":
      drawOpenMouth(p, mx, my - 0.6 * u, 9.2 * u * k, 6 * u, u);
      break;
    case "laugh":
      drawOpenMouth(p, mx, my - 0.4 * u, 11.6 * u * k, 7.8 * u, u, true);
      break;
    case "o":
      p.ell(mx, my, 3.4 * u, 4.4 * u, MOUTH_DARK, 2.4 * u);
      break;
  }
};

const resolveMouth = (base: MouthK, override?: "closed" | "mid" | "open" | "o"): MouthK => {
  if (!override) return base;
  if (override === "closed") return "line";
  if (override === "mid") return "smile";
  if (override === "open") return "grin";
  return "o";
};

// ---- hats -----------------------------------------------------------

const drawHat = (
  p: Pen,
  outfit: ViralOutfit,
  cx: number,
  hc: number,
  u: number,
  ow: number,
  light: number,
  hatTilt: number
) => {
  const hat = outfit.hat ?? "none";
  if (hat === "none") return;
  const W = 2 * HA;
  const headTop = hc - HB;
  const base = rad(hatTilt);
  const col = outfit.hatColor ?? (hat === "crown" ? "#e8b542" : "#2f2b30");
  const trim = outfit.trim ?? "#e8c56a";

  const put = (pts: P2[]) => (base ? rotPts(pts, base, cx, headTop + HB * 0.4) : pts);

  if (hat === "crown") {
    const w = 0.5 * W;
    const bandY = headTop + 0.16 * HB;
    const bandH = 9 * u;
    const tipH = 25 * u;
    const tips = [-1, -0.5, 0, 0.5, 1];
    const edge: P2[] = [[cx - w, bandY]];
    const top: P2[] = [];
    tips.forEach((t, i) => {
      const x = cx + t * w;
      top.push([x, bandY - bandH - (i % 2 === 0 ? tipH : tipH * 0.45)]);
      if (i < tips.length - 1) top.push([cx + (t + 0.25) * w, bandY - bandH - tipH * 0.5]);
    });
    const pts = put([[cx - w, bandY + 6 * u], [cx + w, bandY + 6 * u], [cx + w, bandY - bandH], ...top.reverse(), [cx - w, bandY - bandH]]);
    p.gradFill(pts, col, mul(col, SH_CLOTH), light, 0.3);
    p.poly(pts, null, ow * 0.9);
    // band + jewels
    const band = put([[cx - w, bandY + 6 * u], [cx + w, bandY + 6 * u], [cx + w, bandY - bandH], [cx - w, bandY - bandH]]);
    p.gradFill(band, shade(col, 0.82), mul(col, SH_CLOTH), light, 0.4);
    p.poly(band, null, ow * 0.8);
    tips.forEach((t, i) => {
      const [jx, jy] = put([[cx + t * w * 0.95, bandY - bandH - (i % 2 === 0 ? tipH : tipH * 0.45)]])[0];
      p.dot(jx, jy, 2.6 * u, i % 2 ? "#2f8fbf" : "#c43a45");
    });
    [0, 1, 2, 3].forEach((i) => {
      const [jx, jy] = put([[cx + (i / 3 - 0.5) * 1.7 * w, bandY - bandH * 0.35]])[0];
      p.dot(jx, jy, 2.2 * u, i % 2 ? "#2f8fbf" : "#c43a45");
    });
  } else if (hat === "helmet") {
    const w = 0.6 * W;
    const dome = put([
      [cx - w, headTop + 0.22 * HB],
      ...curve([cx - w, headTop + 0.04 * HB], [cx - w * 0.55, headTop - 0.44 * HB], [cx, headTop - 0.46 * HB], 8),
      ...curve([cx, headTop - 0.46 * HB], [cx + w * 0.55, headTop - 0.44 * HB], [cx + w, headTop + 0.04 * HB], 8),
      [cx + w, headTop + 0.22 * HB],
    ]);
    p.gradFill(dome, col, mul(col, [0.62, 0.64, 0.72]), light, 0.25);
    p.poly(dome, null, ow);
    const brim = put([[cx - w * 1.08, headTop + 0.2 * HB], [cx + w * 1.08, headTop + 0.2 * HB], [cx + w * 1.02, headTop + 0.34 * HB], [cx - w * 1.02, headTop + 0.34 * HB]]);
    p.poly(brim, shade(col, 0.78), ow * 0.8);
    // nose guard
    const ng = put([[cx - 3.4 * u, headTop + 0.3 * HB], [cx + 3.4 * u, headTop + 0.3 * HB], [cx + 2.4 * u, headTop + 0.6 * HB], [cx - 2.4 * u, headTop + 0.6 * HB]]);
    p.poly(ng, shade(col, 0.72), ow * 0.6);
    // plume
    const [px, py] = put([[cx, headTop - 0.4 * HB]])[0];
    p.ell(px, py - 6 * u, 4 * u, 12 * u, "#f4f0e6", ow * 0.6);
  } else if (hat === "tophat" || hat === "bowler") {
    const bw = hat === "tophat" ? 0.66 * W : 0.7 * W;
    const brimY = headTop + 0.14 * HB;
    const brim = put([
      [cx - bw, brimY],
      ...curve([cx - bw, brimY], [cx, brimY + 8 * u], [cx + bw, brimY], 10),
      ...curve([cx + bw, brimY], [cx, brimY - 7 * u], [cx - bw, brimY], 10),
    ]);
    p.poly(brim, shade(col, 0.9), ow * 0.8);
    if (hat === "tophat") {
      const tw = 0.44 * W;
      const th = 0.62 * W;
      const top = put([
        [cx - tw, brimY - 2 * u],
        [cx - tw * 0.94, brimY - th],
        [cx + tw * 0.94, brimY - th],
        [cx + tw, brimY - 2 * u],
      ]);
      p.gradFill(top, col, mul(col, [0.5, 0.48, 0.55]), light, 0.3);
      p.poly(top, null, ow * 0.9);
      const band = put([[cx - tw, brimY - 4 * u], [cx + tw, brimY - 4 * u], [cx + tw, brimY - 15 * u], [cx - tw, brimY - 15 * u]]);
      p.poly(band, trim, ow * 0.5);
    } else {
      const dome = put([
        [cx - 0.46 * W, brimY - 1 * u],
        ...curve([cx - 0.46 * W, brimY - 2 * u], [cx, brimY - 0.5 * W], [cx + 0.46 * W, brimY - 2 * u], 10),
      ]);
      p.gradFill(dome, col, mul(col, [0.5, 0.48, 0.55]), light, 0.3);
      p.poly(dome, null, ow * 0.9);
    }
  } else if (hat === "cowboy") {
    const bw = 0.78 * W;
    const brimY = headTop + 0.18 * HB;
    const brim = put([
      [cx - bw, brimY - 5 * u],
      ...curve([cx - bw, brimY - 5 * u], [cx - bw * 0.5, brimY + 12 * u], [cx, brimY + 13 * u], 8),
      ...curve([cx, brimY + 13 * u], [cx + bw * 0.5, brimY + 12 * u], [cx + bw, brimY - 5 * u], 8),
      ...curve([cx + bw, brimY - 5 * u], [cx, brimY + 1 * u], [cx - bw, brimY - 5 * u], 10),
    ]);
    p.gradFill(brim, col, mul(col, SH_CLOTH), light, 0.3);
    p.poly(brim, null, ow);
    const cw = 0.36 * W;
    const ch = 0.44 * W;
    const crown = put([
      [cx - cw, brimY - 2 * u],
      ...curve([cx - cw, brimY - 2 * u], [cx - cw * 0.9, brimY - ch], [cx - cw * 0.2, brimY - ch + 2 * u], 8),
      ...curve([cx - cw * 0.2, brimY - ch + 2 * u], [cx, brimY - ch + 8 * u], [cx + cw * 0.2, brimY - ch + 2 * u], 8),
      ...curve([cx + cw * 0.2, brimY - ch + 2 * u], [cx + cw * 0.9, brimY - ch], [cx + cw, brimY - 2 * u], 8),
    ]);
    p.gradFill(crown, col, mul(col, SH_CLOTH), light, 0.3);
    p.poly(crown, null, ow * 0.95);
    const band = put([[cx - cw, brimY - 3 * u], [cx + cw, brimY - 3 * u], [cx + cw, brimY - 12 * u], [cx - cw, brimY - 12 * u]]);
    p.poly(band, trim, ow * 0.55);
  } else if (hat === "hardhat") {
    const bw = 0.6 * W;
    const brimY = headTop + 0.16 * HB;
    const dome = put([
      [cx - bw, brimY],
      ...curve([cx - bw, brimY - 2 * u], [cx, brimY - 0.7 * W], [cx + bw, brimY - 2 * u], 10),
    ]);
    p.gradFill(dome, col, mul(col, [0.86, 0.72, 0.32]), light, 0.3);
    p.poly(dome, null, ow);
    const brim = put([[cx - bw * 1.12, brimY], [cx + bw * 1.12, brimY], [cx + bw * 1.04, brimY + 10 * u], [cx - bw * 1.04, brimY + 10 * u]]);
    p.poly(brim, shade(col, 0.86), ow * 0.8);
    p.stroke(put([[cx, brimY - 0.66 * W], [cx, brimY - 2 * u]]), 3 * u, shade(col, 0.7));
  } else if (hat === "chef") {
    const bw = 0.6 * W;
    const brimY = headTop + 0.22 * HB;
    const band = put([[cx - bw, brimY], [cx + bw, brimY], [cx + bw, brimY - 22 * u], [cx - bw, brimY - 22 * u]]);
    p.poly(band, shade(col, 0.93), ow * 0.8);
    const puffs: P2[] = put([
      [cx - bw * 0.95, brimY - 20 * u],
      [cx - bw * 0.7, brimY - 84 * u],
      [cx - bw * 0.22, brimY - 96 * u],
      [cx + bw * 0.25, brimY - 94 * u],
      [cx + bw * 0.72, brimY - 78 * u],
      [cx + bw * 0.95, brimY - 20 * u],
    ]);
    p.shadedFill(puffs, col, mul(col, [0.82, 0.8, 0.79]), light, bw * 0.85, 0.3);
    p.poly(puffs, null, ow * 0.8);
  } else if (hat === "emperor") {
    const bw = 0.72 * W;
    const capY = headTop + 0.16 * HB;
    const cap = put([
      [cx - 0.42 * W, capY],
      ...curve([cx - 0.42 * W, capY - 2 * u], [cx, capY - 0.5 * W], [cx + 0.42 * W, capY - 2 * u], 10),
    ]);
    p.poly(cap, "#23212b", ow * 0.9);
    const boardY = headTop - 0.24 * HB;
    const board = put([[cx - bw, boardY], [cx + bw, boardY], [cx + bw, boardY - 9 * u], [cx - bw, boardY - 9 * u]]);
    p.poly(board, "#1e1c24", ow * 0.8);
    p.stroke(put([[cx - bw, boardY - 1 * u], [cx + bw, boardY - 1 * u]]), 2.4 * u, trim);
    // bead strings at both ends
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const [bx, by] = put([[cx + s * bw * 0.94, boardY + (6 + i * 8) * u]])[0];
        p.dot(bx, by, 2.2 * u, i % 2 ? "#c43a45" : "#e8c56a");
      }
    }
  } else if (hat === "general") {
    const bw = 0.56 * W;
    const brimY = headTop + 0.18 * HB;
    const dome = put([
      [cx - bw, brimY],
      ...curve([cx - bw, brimY - 2 * u], [cx, brimY - 0.75 * W], [cx + bw, brimY - 2 * u], 10),
    ]);
    p.gradFill(dome, col, mul(col, [0.5, 0.42, 0.46]), light, 0.28);
    p.poly(dome, null, ow);
    const brim = put([[cx - bw * 1.08, brimY], [cx + bw * 1.08, brimY], [cx + bw, brimY + 11 * u], [cx - bw, brimY + 11 * u]]);
    p.poly(brim, trim, ow * 0.7);
    const [sx, sy] = put([[cx, brimY - 0.72 * W]])[0];
    p.poly([[sx - 3 * u, sy], [sx + 3 * u, sy], [sx, sy - 18 * u]], trim, ow * 0.6);
    p.ell(sx, sy - 24 * u, 4 * u, 7 * u, "#c43a45", ow * 0.5);
  } else if (hat === "topknot") {
    const hair = mix(outfit.hair ?? HAIR, INK, 0.2);
    const cap = put([
      [cx - 0.42 * W, headTop + 0.24 * HB],
      ...curve([cx - 0.42 * W, headTop + 0.12 * HB], [cx, headTop - 0.16 * HB], [cx + 0.42 * W, headTop + 0.12 * HB], 10),
      [cx + 0.42 * W, headTop + 0.24 * HB],
    ]);
    p.poly(cap, hair, ow * 0.85);
    const [bx, by] = put([[cx, headTop - 0.16 * HB]])[0];
    p.ell(bx, by - 6 * u, 7 * u, 6 * u, hair, ow * 0.6);
    p.stroke(put([[cx - 0.44 * W, headTop + 0.2 * HB], [cx + 0.44 * W, headTop + 0.2 * HB]]), 5 * u, trim);
  } else if (hat === "cap") {
    const bw = 0.46 * W;
    const y = headTop + 0.22 * HB;
    const dome = put([
      [cx - bw, y],
      ...curve([cx - bw, y - 2 * u], [cx, y - 0.48 * W], [cx + bw * 0.6, y - 2 * u], 10),
      [cx + bw * 0.6, y],
    ]);
    p.gradFill(dome, col, mul(col, SH_CLOTH), light, 0.3);
    p.poly(dome, null, ow * 0.9);
    const brim = put([[cx - bw, y], [cx + bw * 1.3, y - 2 * u], [cx + bw * 1.3, y + 8 * u], [cx - bw, y + 6 * u]]);
    p.poly(brim, shade(col, 0.8), ow * 0.7);
  }
};

// ---- reactions -------------------------------------------------------

const drawReaction = (
  p: Pen,
  reaction: ViralReaction,
  phase: number,
  cx: number,
  hc: number,
  u: number,
  facing: number
) => {
  if (reaction === "none") return;
  const wig = Math.sin(phase * Math.PI * 2);
  if (reaction === "sweat") {
    const x = cx + (38 + 2 * wig) * u * (facing || 1);
    const y = hc - 34 * u + wig * 3 * u;
    p.poly([[x, y - 9 * u], [x + 5 * u, y + 4 * u], [x, y + 7 * u], [x - 5 * u, y + 4 * u]], "#9fd4ff", 2 * u);
  } else if (reaction === "anger") {
    const x = cx + (40 + 2 * wig) * u;
    const y = hc - 40 * u;
    p.stroke([[x - 7 * u, y - 4 * u], [x + 7 * u, y + 4 * u]], 4 * u, "#d24b45");
    p.stroke([[x - 7 * u, y + 4 * u], [x + 7 * u, y - 4 * u]], 4 * u, "#d24b45");
  } else if (reaction === "shockLines") {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const a = rad(-40 + s * (14 + i * 14));
        const x0 = cx + s * 44 * u, y0 = hc - 42 * u;
        p.stroke([[x0, y0], [x0 + Math.cos(a) * -22 * u, y0 + Math.sin(a) * 22 * u]], 3 * u, INK);
      }
    }
  } else if (reaction === "question") {
    const x = cx + 46 * u * (facing || 1);
    const y = hc - 52 * u + wig * 3 * u;
    p.arc(x, y, 7 * u, 8 * u, 180, 400, 3.4 * u, INK);
    p.stroke([[x + 5 * u, y + 6 * u], [x, y + 15 * u]], 3.4 * u, INK);
    p.dot(x, y + 22 * u, 2.2 * u, INK);
  } else if (reaction === "sparkle") {
    for (const [sx, sy, k] of [[-1, -1, 1], [1, -1.1, 0.8]] as const) {
      const x = cx + sx * 46 * u, y = hc + sy * 44 * u;
      const r = 12 * u * k * (1 + 0.08 * wig);
      p.poly(
        [[x, y - r], [x + r * 0.22, y - r * 0.22], [x + r, y], [x + r * 0.22, y + r * 0.22], [x, y + r], [x - r * 0.22, y + r * 0.22], [x - r, y], [x - r * 0.22, y - r * 0.22]],
        "#ffe9a8",
        2 * u
      );
    }
  } else if (reaction === "zzz") {
    const x = cx + 40 * u, y = hc - 46 * u;
    p.g.save();
    p.g.font = `bold ${12 * u}px Arial, sans-serif`;
    p.g.fillStyle = INK;
    p.g.textAlign = "center";
    p.g.fillText("Z", ...(p.P(x + wig * 3 * u, y) as [number, number]));
    p.g.font = `bold ${9 * u}px Arial, sans-serif`;
    p.g.fillText("z", ...(p.P(x + 8 * u, y - 12 * u) as [number, number]));
    p.g.restore();
  } else if (reaction === "idea") {
    const x = cx + 42 * u, y = hc - 46 * u;
    p.ell(x, y, 8 * u, 10 * u, "#ffe9a8", 2.4 * u);
    p.poly([[x - 4 * u, y + 8 * u], [x + 4 * u, y + 8 * u], [x + 3 * u, y + 14 * u], [x - 3 * u, y + 14 * u]], "#d8c07a", 1.6 * u);
    for (const s of [-1, 1]) p.stroke([[x + s * 13 * u, y - 10 * u], [x + s * 18 * u, y - 15 * u]], 2.6 * u, "#e0b23c");
  }
};

// ---- main builder ----------------------------------------------------

/**
 * Draws the viral-reference character in the 600 x 1000 card design space.
 * Call through StudioCastStage so the card receives scene light and a ground shadow.
 */
export function drawViralCharacter(p: Pen, outfit: ViralOutfit, opts: ViralOpts = {}): void {
  const {
    view = "front",
    pose = "stand",
    expr = "neutral",
    mouthOverride,
    phase = 0,
    blink = false,
    look = 0,
    lean = 0,
    headTilt = 0,
    hatTilt = 0,
    squash = 0,
    bounce = 0,
    armL,
    armR,
    reaction = "none",
    reactionPhase = 0,
    facing = 0,
    light = rad(-120),
    seed = 1,
  } = opts;

  const side = view === "side";
  const u = U;
  const two = Math.PI * 2;
  const sq = clamp(squash, -0.2, 0.2);
  const H = headShape(seed, facing, sq);
  const W = 2 * H.a;
  const HH = 2 * H.b;

  // vertical layout: short legs below a long tunic, head directly on the shoulders
  const sole = SOLE - bounce;
  const legLen = 0.5 * (2 * HB);
  const torsoLen = 1.95 * (2 * HB) * (1 + sq * 0.4);
  const hem = sole - legLen;
  const chin = hem - torsoLen;
  const hc = chin - H.b;
  const hipY = hem + 0.1 * HH;

  const thick = thickAngle(light);
  const ow = 4.4 * u; // ~4.4 % head width, matching the reference ink weight
  const cloth = outfit.top;
  const trim = outfit.trim ?? mix(cloth, INK, 0.35);
  const legCol = mix(outfit.pants ?? "#2d2932", INK, 0.28);
  const shoeCol = outfit.shoes ?? "#2a2529";
  const skin = outfit.skin ?? SKIN;

  // ---- legs (behind the tunic) ----
  p.rot = null;
  const walk = pose === "walk";
  for (const [s, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = walk ? Math.max(0, Math.sin(two * (phase + ph))) * 22 * u : 0;
    const hx = 300 + s * 17 * u;
    const fx = 300 + s * 19 * u + (walk ? s * Math.cos(two * (phase + ph)) * 8 * u : 0);
    const fy = sole - 5 * u - up;
    const kx = (hx + fx) / 2 + s * 1.5 * u;
    const ky = (hipY + fy) / 2;
    p.stroke(curve([hx, hipY], [kx, ky], [fx, fy]), 4.1 * u, legCol);
    p.ell(fx + s * 2.5 * u, fy + 1.2 * u, 9 * u, 3.6 * u, shoeCol, 2 * u);
  }

  // ---- torso rotation ----
  const A = lean + (walk ? 1.2 * Math.sin(two * phase) : 0);
  p.rot = A ? [rad(A), 300, hipY] : null;

  // Tunic profile: rounded shoulders, slight waist, flared hem (measured reference silhouette).
  const tA = 0.47 * W * (1 + sq * 0.55);
  const tcx = 300 + 2 * u * facing;
  const L = torsoLen;
  const profile: P2[] = [
    [tcx + 0.5 * tA, chin - 0.02 * L],
    [tcx + 0.82 * tA, chin + 0.035 * L],
    [tcx + 0.96 * tA, chin + 0.13 * L],
    [tcx + 1.0 * tA, chin + 0.38 * L],
    [tcx + 0.95 * tA, chin + 0.68 * L],
    [tcx + 1.0 * tA, chin + 0.92 * L],
    [tcx + 0.84 * tA, hem - 1 * u],
    [tcx + 0.5 * tA, hem + 1.5 * u],
    [tcx, hem + 2 * u],
  ];
  const rightSide = smoothPts(profile, 6);
  const leftSide = mirrorPts(rightSide, tcx).reverse();
  const tp: P2[] = [...rightSide, ...leftSide.slice(1)];

  const shoulderY = chin + 0.08 * torsoLen;
  const shoulder = (s: number): P2 => [tcx + s * 0.7 * tA, shoulderY];

  // ---- cape behind ----
  if (outfit.cape) {
    const capePts: P2[] = [
      [tcx - 0.58 * tA, chin + 0.06 * torsoLen],
      [tcx + 0.58 * tA, chin + 0.06 * torsoLen],
      [tcx + 0.95 * tA, hem + 14 * u],
      [tcx + 0.55 * tA, hem + 10 * u],
      [tcx, hem + 18 * u],
      [tcx - 0.55 * tA, hem + 10 * u],
      [tcx - 0.95 * tA, hem + 14 * u],
    ];
    p.gradFill(capePts, outfit.cape, mul(outfit.cape, SH_CLOTH), light, 0.25);
    p.poly(capePts, null, ow * 0.9);
  }

  // ---- arms ----
  const upper = 0.25 * torsoLen;
  const fore = 0.22 * torsoLen;

  const makeArm = (s: number, front: boolean) => {
    const S = shoulder(s);
    const custom = s < 0 ? armL : armR;
    if (custom?.elbow && custom?.hand) return { pts: [S, custom.elbow, custom.hand] as [P2, P2, P2], front: custom.front ?? front };
    if (custom?.angle !== undefined) {
      const a1 = rad(custom.angle);
      const ex = S[0] + Math.sin(a1) * s * upper;
      const ey = S[1] + Math.cos(a1) * upper;
      const a2 = a1 + rad(custom.bend ?? 12);
      const hx = ex + Math.sin(a2) * s * fore;
      const hy = ey + Math.cos(a2) * fore;
      return { pts: [S, [ex, ey], [hx, hy]] as [P2, P2, P2], front: custom.front ?? custom.angle > 40 };
    }
    if (pose === "point" && s > 0) {
      return { pts: [S, [S[0] + 0.42 * tA, S[1] + 0.16 * torsoLen], [S[0] + 0.95 * tA, S[1] + 0.1 * torsoLen]] as [P2, P2, P2], front: true };
    }
    if (pose === "wave" && s > 0) {
      return { pts: [S, [S[0] + 0.4 * tA, S[1] - 0.12 * torsoLen], [S[0] + 0.62 * tA, S[1] - 0.42 * torsoLen]] as [P2, P2, P2], front: true };
    }
    if (pose === "think" && s > 0) {
      return { pts: [S, [S[0] + 0.32 * tA, S[1] + 0.34 * torsoLen], [tcx + 0.24 * tA, chin + 0.14 * torsoLen]] as [P2, P2, P2], front: true };
    }
    if (pose === "hold") {
      return { pts: [S, [S[0] + s * 0.2 * tA, S[1] + 0.3 * torsoLen], [tcx + s * 0.3 * tA, chin + 0.55 * torsoLen]] as [P2, P2, P2], front: true };
    }
    if (pose === "shrug") {
      return { pts: [S, [S[0] + s * 0.34 * tA, S[1] + 0.1 * torsoLen], [S[0] + s * 0.44 * tA, S[1] - 0.12 * torsoLen]] as [P2, P2, P2], front: true };
    }
    const sw = walk ? Math.sin(two * phase) * 0.06 * torsoLen : 0;
    const ex = S[0] + s * 0.16 * tA;
    const ey = S[1] + upper;
    const hx = ex + s * 0.08 * tA + sw * s;
    const hy = ey + fore;
    return { pts: [S, [ex, ey], [hx, hy]] as [P2, P2, P2], front };
  };

  const arms = [makeArm(-1, true), makeArm(1, true)];
  const armCol = mix(cloth, INK, 0.85);
  const drawArm = (a: { pts: [P2, P2, P2] }) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 4 * u, armCol);
    p.ell(a.pts[2][0], a.pts[2][1], 5.4 * u, 5.8 * u, skin, 2 * u);
  };

  for (const a of arms) if (!a.front) drawArm(a);

  // ---- tunic ----
  p.gradFill(tp, cloth, mul(cloth, SH_CLOTH), light);
  p.clip(tp, () => {
    if (outfit.waistcoat) {
      const vx = tcx;
      p.poly(
        [
          [vx - 0.68 * tA, chin + 0.06 * torsoLen],
          [vx + 0.68 * tA, chin + 0.06 * torsoLen],
          [vx + 0.58 * tA, hem - 0.02 * torsoLen],
          [vx, hem + 6 * u],
          [vx - 0.58 * tA, hem - 0.02 * torsoLen],
        ],
        outfit.waistcoat,
        1.6 * u
      );
      if (outfit.spots) {
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 3; c++) {
            const x = vx + (c - 1) * 0.34 * tA + (r % 2 ? 0.16 * tA : 0);
            const y = chin + (0.24 + r * 0.18) * torsoLen;
            p.dot(x, y, 2.1 * u, "#262126");
          }
        }
      }
    }
    if (outfit.apron) {
      p.poly(
        [
          [tcx - 0.58 * tA, chin + 0.28 * torsoLen],
          [tcx + 0.58 * tA, chin + 0.28 * torsoLen],
          [tcx + 0.66 * tA, hem + 4 * u],
          [tcx - 0.66 * tA, hem + 4 * u],
        ],
        outfit.apron,
        2 * u
      );
      p.poly(
        [
          [tcx + 0.12 * tA, chin + 0.44 * torsoLen],
          [tcx + 0.42 * tA, chin + 0.44 * torsoLen],
          [tcx + 0.42 * tA, chin + 0.6 * torsoLen],
          [tcx + 0.12 * tA, chin + 0.6 * torsoLen],
        ],
        null,
        1.5 * u
      );
    }
    if (outfit.armor) {
      for (let i = 0; i < 4; i++) {
        const y = chin + (0.28 + i * 0.14) * torsoLen;
        p.stroke([[tcx - 0.8 * tA, y], [tcx + 0.8 * tA, y]], 2.4 * u, trim);
      }
      p.dot(tcx, chin + 0.18 * torsoLen, 4 * u, trim);
    }
    if (outfit.collar) {
      p.poly(
        [
          [tcx - 0.2 * tA, chin + 0.02 * torsoLen],
          [tcx, chin + 0.1 * torsoLen],
          [tcx + 0.2 * tA, chin + 0.02 * torsoLen],
          [tcx + 0.14 * tA, chin - 0.02 * torsoLen],
          [tcx - 0.14 * tA, chin - 0.02 * torsoLen],
        ],
        outfit.collar,
        1.6 * u
      );
    }
    if (outfit.buttons) {
      for (let i = 0; i < 3; i++) p.dot(tcx, chin + (0.2 + i * 0.15) * torsoLen, 2.2 * u, outfit.buttons);
    }
  });
  p.inkRing(tp, ow, thick, 0.34);

  if (outfit.belt) {
    const belt = outfit.belt;
    p.clip(tp, () => {
      const y = chin + 0.62 * torsoLen;
      p.poly([[tcx - tA, y], [tcx + tA, y], [tcx + tA, y + 13 * u], [tcx - tA, y + 13 * u]], belt, 2 * u);
    });
    const by = chin + 0.62 * torsoLen + 6.5 * u;
    p.poly([[tcx - 7 * u, by], [tcx + 7 * u, by], [tcx + 5 * u, by + 9 * u], [tcx - 5 * u, by + 9 * u]], trim, 1.6 * u);
  }

  // ---- arms in front ----
  for (const a of arms) if (a.front) drawArm(a);

  // ---- head ----
  const Ah = A + headTilt;
  const [cpx, cpy] = rotPts([[300, chin]], rad(A), 300, hipY)[0];
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;

  const hx = 300 + 2 * u * facing;
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a, 0.32, 0.86, 1.18);
  p.inkRing(hp, ow, thick, 0.34);

  if (outfit.fringe) {
    const hairCol = mix(outfit.hair ?? HAIR, INK, 0.15);
    const fy = hc - H.b + 0.08 * HH;
    const fringe = [
      ...curve([hx - 0.58 * H.a, fy + 5 * u], [hx - 0.3 * H.a, fy - 5 * u], [hx - 0.02 * H.a, fy + 2 * u], 8),
      ...curve([hx - 0.02 * H.a, fy + 2 * u], [hx + 0.24 * H.a, fy - 5 * u], [hx + 0.56 * H.a, fy + 5 * u], 8),
    ];
    p.poly([...fringe, [hx + 0.6 * H.a, hc - H.b + 2.5 * u], [hx - 0.62 * H.a, hc - H.b + 2.5 * u]], hairCol, ow * 0.7);
  }

  drawHat(p, outfit, hx, hc, u, ow, light, hatTilt);

  // ---- face ----
  const F = FACE[expr];
  const lid = blink === true ? 1 : Number(blink) || 0;
  const eyeY = hc - 3 * u;
  const ex = 14 * u;
  const mouthK = resolveMouth(F.mouth, mouthOverride);
  const browY = eyeY - 16 * u;

  for (const s of [-1, 1]) {
    let k: EyeK = F.eye[s > 0 ? 1 : 0];
    if (lid >= 1 && k !== "happy") k = "slash";
    else if (lid > 0.35 && (k === "dot" || k === "wide")) k = "lid";
    const x = hx + s * ex + (side ? 5 * u : 0);
    drawEye(p, k, x, eyeY, u, s, look, skin);
    drawBrow(p, x, browY, F.brow[s > 0 ? 1 : 0], F.brow[s > 0 ? 0 : 1], s, u);
    if (outfit.glasses) p.ell(x, eyeY, 7.2 * u, 6.2 * u, null, 1.6 * u);
  }
  if (outfit.glasses) p.stroke([[hx - ex + 7.2 * u, eyeY], [hx + ex - 7.2 * u, eyeY]], 1.6 * u);

  const mx = hx + (side ? 8 * u : 0);
  const my = hc + 28 * u;
  drawMouth(p, mouthK, mx, my, u);

  if (outfit.moustache && outfit.moustache !== "none") {
    if (outfit.moustache === "thin") {
      p.stroke([[mx - 11 * u, my - 13 * u], [mx - 4 * u, my - 10.5 * u], [mx, my - 11.5 * u], [mx + 4 * u, my - 10.5 * u], [mx + 11 * u, my - 13 * u]], 4.2 * u);
    } else {
      for (const s of [-1, 1]) {
        const pts = curve([mx + s * 1.5 * u, my - 6 * u], [mx + s * 10 * u, my - 10 * u], [mx + s * 14 * u, my - 2 * u]);
        p.stroke(pts, 3.4 * u);
        p.dot(mx + s * 14 * u, my - 2 * u, 2.2 * u);
      }
    }
  }

  drawReaction(p, reaction, reactionPhase, hx, hc, u, facing);

  p.rot = null;
}

// ---- preset cast -----------------------------------------------------

export interface ViralCastSpec extends ViralOutfit {
  id: string;
}

export const VIRAL_CAST: Record<string, ViralCastSpec> = {
  king: {
    id: "king",
    top: "#b2232f",
    trim: "#e9bd49",
    cape: "#871620",
    collar: "#e9bd49",
    hat: "crown",
    hatColor: "#e9bd49",
    pants: "#241f24",
    moustache: "none",
  },
  blacksmith: {
    id: "blacksmith",
    top: "#b3742b",
    trim: "#7c4a18",
    apron: "#8a5a22",
    belt: "#6e4216",
    hat: "none",
    moustache: "thin",
  },
  knight: {
    id: "knight",
    top: "#2e7d74",
    trim: "#dfe3e7",
    collar: "#2e7d74",
    hat: "helmet",
    hatColor: "#d9dde3",
    buttons: "#d9dde3",
  },
  miner: {
    id: "miner",
    top: "#3d9c6b",
    trim: "#2b6a49",
    hat: "hardhat",
    hatColor: "#f2c22f",
    fringe: true,
    hair: "#3b2a22",
  },
  cowboy: {
    id: "cowboy",
    top: "#b7312b",
    trim: "#e8d7ae",
    hat: "cowboy",
    hatColor: "#6d4c2c",
    buttons: "#e8d7ae",
    moustache: "thin",
  },
  swindler: {
    id: "swindler",
    top: "#3a2f3c",
    trim: "#f2eee8",
    hat: "tophat",
    hatColor: "#2c2830",
    waistcoat: "#f2eee8",
    spots: true,
    moustache: "handlebar",
    collar: "#b23a3a",
  },
  emperor: {
    id: "emperor",
    top: "#2d316c",
    trim: "#e6bd4f",
    hat: "emperor",
    hatColor: "#23212b",
    belt: "#e6bd4f",
    collar: "#e6bd4f",
  },
  general: {
    id: "general",
    top: "#a41d26",
    trim: "#e6bd4f",
    hat: "general",
    hatColor: "#8f1a20",
    armor: true,
    belt: "#e6bd4f",
  },
  chef: {
    id: "chef",
    top: "#f4f0e8",
    trim: "#d8d0c3",
    hat: "chef",
    hatColor: "#fbf8f1",
    apron: "#fbf8f1",
    buttons: "#d8d0c3",
  },
  advisor: {
    id: "advisor",
    top: "#3c55a0",
    trim: "#e9e6dc",
    hat: "cap",
    hatColor: "#2c3c70",
    collar: "#e9e6dc",
  },
  townsman: {
    id: "townsman",
    top: "#5f7f48",
    trim: "#e6dcc2",
    hat: "bowler",
    hatColor: "#3a3330",
    buttons: "#e6dcc2",
  },
  farmer: {
    id: "farmer",
    top: "#c9a24a",
    trim: "#7d5a22",
    hat: "topknot",
    hatColor: "#2c2422",
    fringe: true,
    hair: "#2c2422",
  },
};

export type ViralCastId = keyof typeof VIRAL_CAST;

export const drawViralCast = (id: ViralCastId, p: Pen, opts: ViralOpts = {}): void =>
  drawViralCharacter(p, VIRAL_CAST[id], opts);

/** Visual-standard alias: the viral builder is a full Bob Says So character replacement. */
export const drawBobCharacter = drawViralCharacter;
