import {
  Pen,
  INK,
  SKIN,
  mul,
  shade,
  mix,
  headBlob,
  blobPts,
  thickAngle,
  type Blob,
  type Build,
} from "./rendering";
import { drawArmLimb, type HandShape } from "./StudioHands";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.7];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};

const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];

const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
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

const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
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

export type BobExpr =
  | "neutral"
  | "deadpan"
  | "smile"
  | "grin"
  | "laugh"
  | "shock"
  | "nervous"
  | "stern"
  | "worried"
  | "dazed"
  | "talking";

export type BobPose = "stand" | "walk" | "point" | "hold" | "wave" | "panic" | "sit" | "think";

export type BobHair = "short" | "messy" | "bob" | "bun" | "cap" | "beanie" | "bald";

export type BobReaction =
  | "none"
  | "sweat"
  | "anger"
  | "shockLines"
  | "question"
  | "sparkle"
  | "zzz"
  | "idea";

export interface BobArmPose {
  elbow?: P2;
  hand?: P2;
  /** Degrees from straight down (0 = down, 90 = horizontal out, 145 = raised up). */
  angle?: number;
  /** Elbow bend in degrees (positive = bends inward/upward). */
  bend?: number;
  /** Draw arm in front of torso. */
  front?: boolean;
  /** Hand shape (default is inferred from pose / raise angle). */
  grip?: HandShape;
  /** Wrist drag / follow-through in degrees (see StudioActing.animateArm). */
  wristBend?: number;
  /** -1..1 finger flutter for open/wave hands. */
  flutter?: number;
}

export interface BobOutfit {
  top: string;
  pants: string;
  shoes?: string;
  skin?: string;
  hair?: BobHair;
  hairColor?: string;
  hatColor?: string;
  build?: Build;
  glasses?: boolean;
  coat?: string;
  tie?: string;
  badge?: boolean;
  apron?: string;
  facialHair?: "none" | "stubble" | "moustache";
}

export interface BobCharOpts {
  view?: "front" | "side";
  pose?: BobPose;
  expr?: BobExpr;
  mouthOverride?: "closed" | "mid" | "open" | "o";
  phase?: number;
  blink?: boolean | number;
  look?: number;
  tilt?: number;
  /** Continuous forward/back torso lean in degrees (additive with tilt). */
  lean?: number;
  headTilt?: number;
  /** Secondary follow-through tilt in degrees for cap/beanie/hair. */
  hatTilt?: number;
  /** Squash & stretch factor (-0.15..0.15) anchored at feet. */
  squash?: number;
  /** Vertical hop/bounce offset in canvas units (positive = up). */
  bounce?: number;
  /** Continuous left/right arm overrides. */
  armL?: BobArmPose;
  armR?: BobArmPose;
  /** 2D comic reaction overlay beside/above the head. */
  reaction?: BobReaction;
  /** Continuous phase [0..1] for reaction overlay wiggle/bob. */
  reactionPhase?: number;
  facing?: -1 | 0 | 1;
  light?: number;
  seed?: number;
  prop?: "none" | "coffee" | "phone" | "clipboard" | "folder";
}

type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "grin" | "laugh" | "o" | "O" | "wave";

const FACE: Record<BobExpr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  deadpan: { eye: ["lid", "lid"], brow: [1, 0], mouth: "dash" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["happy", "happy"], brow: [-4, -4], mouth: "laugh" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  worried: { eye: ["small", "small"], brow: [-3, 2.5], mouth: "frown" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  talking: { eye: ["dot", "dot"], brow: [-1.5, -2], mouth: "grin" },
};

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

const halfLid = (k: EyeK): EyeK =>
  k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k;

const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;

const drawEye = (
  p: Pen,
  kind: EyeK,
  x: number,
  ey: number,
  u: number,
  side: number,
  look: number,
  skin: string
) => {
  const lx = x + look * 3 * u;
  const lw = 3.8 * u;
  switch (kind) {
    case "dot":
      p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0);
      break;
    case "small":
      p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0);
      break;
    case "lid":
      p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180);
      p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw);
      break;
    case "slit":
      p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180);
      p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw);
      break;
    case "happy":
      p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
      break;
    case "dash":
      p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw);
      break;
    case "shock":
    case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
      p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") {
        p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360);
        p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u);
      }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) {
        s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      }
      p.stroke(s, 2.4 * u);
      break;
    }
  }
};

const drawDMouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH_DARK, 0, 0, 180);
  p.clip(
    [[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]],
    () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180)
  );
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const drawMouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash":
      p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw);
      break;
    case "frown":
      p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw);
      break;
    case "smirk":
      p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw);
      break;
    case "smile":
      p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
      break;
    case "grin":
      drawDMouth(p, mx, my - u, 12 * u * k, 8 * u, u);
      break;
    case "laugh":
      drawDMouth(p, mx, my, 16 * u * k, 11 * u, u, true);
      break;
    case "o":
      p.ell(mx + 2 * u, my, 3.5 * u, 4.5 * u, MOUTH_DARK, 2.8 * u);
      break;
    case "O":
      p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH_DARK, 3.2 * u);
      break;
    case "wave": {
      const s: P2[] = [];
      for (let i = 0; i <= 12; i++) {
        s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]);
      }
      p.stroke(s, 3 * u);
      break;
    }
  }
};

const resolveMouth = (base: MouthK, override?: "closed" | "mid" | "open" | "o"): MouthK => {
  if (!override) return base;
  if (override === "closed") return "dash";
  if (override === "mid") return "smile";
  if (override === "open") return "grin";
  return "o";
};

const drawHairOrHat = (
  p: Pen,
  o: BobOutfit,
  hp: P2[],
  H: Blob,
  cx: number,
  hc: number,
  light: number,
  ow: number,
  facing: number,
  side: boolean,
  hatTiltDeg = 0
) => {
  const hair = o.hair ?? "short";
  if (hair === "bald") return;

  const hatRad = rad(hatTiltDeg);
  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const crown = hc - H.b;
  const col = hair === "cap" || hair === "beanie" ? o.hatColor ?? "#2f5f6a" : o.hairColor ?? "#3a2820";

  if (hair === "bun") {
    const [bx, by] = rotPts(
      [[side ? cx - 44 * u : cx - facing * 14 * u, crown + 4 * u]],
      hatRad,
      cx,
      hc
    )[0];
    p.ell(bx, by, 16 * u, 15 * u, col, ow * 0.8);
  }

  const cut = crown + (hair === "cap" ? 0.3 : hair === "beanie" ? 0.34 : 0.4) * HH;
  const keep = (x: number, y: number) =>
    y < cut || (side && (hair === "short" || hair === "messy" || hair === "bob") && x < cx - 8 * u && y < hc + 0.45 * H.b);

  const n = hp.length;
  const startIdx = Math.max(
    0,
    hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
  );
  let arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
    .filter(([x, y]) => keep(x, y))
    .map(([x, y]) => [cx + (x - cx) * 1.04, hc + (y - hc) * 1.04] as P2);

  if (arc.length < 3) return;
  if (hair === "messy") {
    const [x0, y0] = arc[arc.length - 1];
    const [x1, y1] = arc[0];
    for (let i = 1; i < 6; i++) {
      arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 6 * u : -2 * u)]);
    }
  }
  if (hatRad) arc = rotPts(arc, hatRad, cx, hc);

  p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
  p.poly(arc, null, ow * 0.9);

  if (hair === "cap") {
    const totalRot = H.rot + hatRad;
    const deg = (totalRot * 180) / Math.PI;
    if (side) {
      p.poly(
        rotPts([[cx + 38 * u, cut - 2 * u], [cx + 72 * u, cut + 4 * u], [cx + 38 * u, cut + 6 * u]], totalRot, cx, hc),
        shade(col, 0.8),
        ow * 0.85
      );
    } else {
      const s = facing || 1;
      const [px, py] = rotPts([[cx + s * 4 * u, cut + 1.5 * u]], totalRot, cx, hc)[0];
      p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow * 0.85, 0, 180, deg);
    }
  } else if (hair === "beanie") {
    const [px, py] = rotPts([[cx, crown - 4 * u]], H.rot + hatRad, cx, hc)[0];
    p.ell(px, py, 9 * u, 9 * u, shade(col, 1.1), ow * 0.8);
  }
};

const drawReaction = (
  p: Pen,
  reaction: BobReaction,
  phase: number,
  cx: number,
  hc: number,
  H: Blob,
  u: number,
  facing: number
) => {
  if (reaction === "none") return;
  const s = facing || 1;
  const bob = Math.sin(phase * Math.PI * 2) * 3.5 * u;
  const rx = cx + s * (H.a + 18 * u);
  const ry = hc - H.b * 0.72 + bob;

  switch (reaction) {
    case "sweat": {
      const dropY = hc - 16 * u + (phase % 1) * 14 * u;
      const dx = cx + s * (H.a - 4 * u);
      p.poly(
        [
          [dx, dropY - 10 * u],
          [dx + 6 * u, dropY + 2 * u],
          [dx + 4 * u, dropY + 9 * u],
          [dx - 4 * u, dropY + 9 * u],
          [dx - 6 * u, dropY + 2 * u],
        ],
        "#7dd3fc",
        2.2 * u
      );
      break;
    }
    case "anger": {
      const w = 9 * u + Math.sin(phase * Math.PI * 4) * 1.5 * u;
      const ax = cx + s * (H.a * 0.72);
      const ay = hc - H.b * 0.78;
      p.stroke([[ax - w, ay - 2 * u], [ax - 3 * u, ay - 3 * u], [ax - 2 * u, ay - w]], 2.6 * u, "#ef4444");
      p.stroke([[ax + w, ay - 2 * u], [ax + 3 * u, ay - 3 * u], [ax + 2 * u, ay - w]], 2.6 * u, "#ef4444");
      p.stroke([[ax - w, ay + 4 * u], [ax - 3 * u, ay + 5 * u], [ax - 2 * u, ay + w + 2 * u]], 2.6 * u, "#ef4444");
      p.stroke([[ax + w, ay + 4 * u], [ax + 3 * u, ay + 5 * u], [ax + 2 * u, ay + w + 2 * u]], 2.6 * u, "#ef4444");
      break;
    }
    case "shockLines": {
      for (let i = -2; i <= 2; i++) {
        const ang = rad(-90 + i * 24 + s * 18);
        const r0 = H.b + 10 * u;
        const r1 = H.b + 26 * u + (i % 2 ? 4 * u : 0);
        p.stroke(
          [
            [cx + Math.cos(ang) * r0, hc + Math.sin(ang) * r0],
            [cx + Math.cos(ang) * r1, hc + Math.sin(ang) * r1],
          ],
          3 * u,
          "#facc15"
        );
      }
      break;
    }
    case "question": {
      p.arc(rx, ry - 8 * u, 9 * u, 9 * u, 175, 40, 4.2 * u, INK);
      p.stroke([[rx, ry + 1 * u], [rx, ry + 9 * u]], 4.2 * u, INK);
      p.dot(rx, ry + 16 * u, 2.8 * u, INK);
      break;
    }
    case "sparkle": {
      const sc = 1 + 0.18 * Math.sin(phase * Math.PI * 2);
      const r = 13 * u * sc;
      const ri = 4.2 * u * sc;
      const pts: P2[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const radLen = i % 2 === 0 ? r : ri;
        pts.push([rx + Math.cos(a) * radLen, ry + Math.sin(a) * radLen]);
      }
      p.poly(pts, "#fde047", 2.2 * u);
      break;
    }
    case "zzz": {
      const drift = (phase % 1) * 14 * u;
      for (const [idx, ox, oy, sz] of [[0, 0, 0, 7 * u], [1, 14 * u, -16 * u, 10 * u]] as const) {
        const zx = rx + ox;
        const zy = ry + oy - drift * (idx + 1) * 0.5;
        p.stroke(
          [[zx - sz, zy - sz], [zx + sz, zy - sz], [zx - sz, zy + sz], [zx + sz, zy + sz]],
          3 * u,
          "#93c5fd"
        );
      }
      break;
    }
    case "idea": {
      const iy = hc - H.b - 22 * u + bob;
      p.ell(cx, iy, 11 * u, 12 * u, "#fef08a", 2.4 * u);
      p.poly(
        [[cx - 5 * u, iy + 11 * u], [cx + 5 * u, iy + 11 * u], [cx + 4 * u, iy + 17 * u], [cx - 4 * u, iy + 17 * u]],
        "#94a3b8",
        2 * u
      );
      for (let i = -2; i <= 2; i++) {
        const a = rad(-90 + i * 32);
        p.stroke(
          [[cx + Math.cos(a) * 15 * u, iy + Math.sin(a) * 15 * u], [cx + Math.cos(a) * 23 * u, iy + Math.sin(a) * 23 * u]],
          2.4 * u,
          "#facc15"
        );
      }
      break;
    }
  }
};

const drawProp = (p: Pen, prop: NonNullable<BobCharOpts["prop"]>, hx: number, hy: number, u: number) => {
  if (prop === "none") return;
  if (prop === "coffee") {
    p.poly(
      [[hx - 10 * u, hy - 22 * u], [hx + 10 * u, hy - 22 * u], [hx + 8 * u, hy + 4 * u], [hx - 8 * u, hy + 4 * u]],
      "#f8fafc",
      2.4 * u
    );
    p.poly(
      [[hx - 11.5 * u, hy - 26 * u], [hx + 11.5 * u, hy - 26 * u], [hx + 11 * u, hy - 21 * u], [hx - 11 * u, hy - 21 * u]],
      "#334155",
      2 * u
    );
  } else if (prop === "phone") {
    p.poly(
      [[hx - 8 * u, hy - 24 * u], [hx + 8 * u, hy - 24 * u], [hx + 8 * u, hy + 2 * u], [hx - 8 * u, hy + 2 * u]],
      "#1e293b",
      2.2 * u
    );
    p.poly(
      [[hx - 5.5 * u, hy - 20 * u], [hx + 5.5 * u, hy - 20 * u], [hx + 5.5 * u, hy - 2 * u], [hx - 5.5 * u, hy - 2 * u]],
      "#7dd3fc",
      0
    );
  } else if (prop === "clipboard" || prop === "folder") {
    p.poly(
      [[hx - 14 * u, hy - 28 * u], [hx + 14 * u, hy - 28 * u], [hx + 14 * u, hy + 6 * u], [hx - 14 * u, hy + 6 * u]],
      prop === "clipboard" ? "#b47b4c" : "#eab308",
      2.4 * u
    );
    if (prop === "clipboard") {
      p.poly(
        [[hx - 10 * u, hy - 22 * u], [hx + 10 * u, hy - 22 * u], [hx + 10 * u, hy + 2 * u], [hx - 10 * u, hy + 2 * u]],
        "#f8fafc",
        1.5 * u
      );
    }
  }
};

/**
 * Reference-grade Bob Says So character builder on top of Bridge toon.ts Pen primitives:
 * organic superellipse head/torso, radial crescent shading, directional torso gradient,
 * thick-thin plum ink outlines oriented to the 3D light, and front/side views.
 */
export function drawBobCharacter(p: Pen, outfit: BobOutfit, opts: BobCharOpts = {}): void {
  const {
    view = "front",
    pose = "stand",
    expr = "neutral",
    mouthOverride,
    phase = 0,
    blink = false,
    look = 0,
    tilt = 0,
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
    prop = "none",
  } = opts;

  const side = view === "side";
  const Bd = BUILD[outfit.build ?? "adult"];
  const skin = outfit.skin ?? SKIN;
  const lid = blink === true ? 1 : Number(blink) || 0;
  const two = Math.PI * 2;
  const sq = clamp(squash, -0.25, 0.25);
  const rawH = side
    ? { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (((Math.sin(seed * 91.7) + 1) * 0.5) - 0.5)) }
    : headBlob(seed, Bd.a, facing);
  const H: Blob = {
    ...rawH,
    a: rawH.a * (1 + sq * 0.35),
    b: rawH.b * (1 - sq * 0.45),
  };

  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const sole = 975 - bounce;
  const vScale = 1 - sq;
  const tall = (1 + Bd.torso * vScale + Bd.legs * vScale) * HH;
  const bob = pose === "walk" ? 0.018 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = pose === "sit" ? sole - 0.2 * HH * vScale : sole - Bd.legs * vScale * HH + bob;
  const chin = torsoBot - Bd.torso * vScale * HH;
  const hc = chin - H.b;
  const hipY = torsoBot - 0.12 * HH * vScale;
  const thick = thickAngle(light);
  const ow = 5 * u;

  const legCol = mix(outfit.pants, INK, 0.52);
  const farLegCol = mix(outfit.pants, INK, 0.72);
  const bodyColor = outfit.coat ?? outfit.top;
  const armCol = mix(bodyColor, INK, 0.45);
  const shoeCol = outfit.shoes ?? INK;

  // ---- Legs + Shoes ----
  p.rot = null;
  if (pose === "sit") {
    for (const s of [-1, 1]) {
      const h: P2 = [300 + s * 14 * u, hipY];
      const k: P2 = [300 + s * 34 * u, hipY + 0.2 * HH];
      const f: P2 = [300 + s * 42 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), 5.8 * u, legCol);
      p.stroke([[f[0] - s * 2 * u, f[1]], [f[0] + s * 12 * u, f[1] - 4 * u]], 7.5 * u, shoeCol);
    }
  } else {
    const L = pose === "walk" ? 36 : 0;
    for (const [s, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = L ? Math.max(0, Math.sin(two * (phase + ph))) * L : 0;
      const hx = 300 + (side ? s * 4 * u : s * 15 * u);
      const fx = 300 + (side ? Math.sin(two * (phase + ph)) * 34 * u * (pose === "walk" ? 1 : 0.1) : s * 20 * u);
      const fy = sole - 4 * u - up;
      const kx = (hx + fx) / 2 + (side ? 6 * u : s * (1.5 * u + up * 0.16));
      const ky = (hipY + fy) / 2 - up * 0.08;
      p.stroke(curve([hx, hipY], [kx, ky], [fx, fy]), 5.8 * u, side && s < 0 ? farLegCol : legCol);
      p.stroke([[fx - 3 * u, fy], [fx + (side ? 13 : s * 12) * u, fy + 0.5 * u]], 7.5 * u, shoeCol);
    }
  }

  // ---- Upper Body ----
  const sway = pose === "walk" ? 1.2 * Math.sin(two * phase) : 0;
  const A = tilt + lean + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;

  const T: Blob = {
    a: (side ? (outfit.build === "stout" ? 0.36 : 0.31) * W : ((Bd.tw / 2) * W) / 1.06) * (1 + sq * 0.75),
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2,
    nBot: 2.6,
    egg: outfit.build === "stout" ? 0.17 : 0.12,
    asym: side ? 0.06 : 0.04 * facing,
    rot: 0,
    noise: 0.006,
    seed: seed + 7,
  };
  const tcx = 300 + (side ? 2 * u : 3 * u * facing);
  const tcy = torsoBot - T.b;
  const tp = blobPts(tcx, tcy, T);
  const sh = (s: number): P2 => [tcx + s * 0.85 * T.a, chin + 0.12 * HH];
  const sw = pose === "walk" ? Math.sin(two * phase) : 0;

  const makeArm = (s: number, front: boolean): { pts: [P2, P2, P2]; front: boolean } => {
    const S = sh(s);
    const custom = s < 0 ? armL : armR;
    if (custom) {
      if (custom.elbow && custom.hand) {
        return { pts: [S, custom.elbow, custom.hand], front: custom.front ?? front };
      }
      if (custom.angle !== undefined) {
        const upperLen = 0.48 * HH;
        const foreLen = 0.44 * HH;
        const a1 = rad(custom.angle);
        const ex = S[0] + Math.sin(a1) * s * upperLen;
        const ey = S[1] + Math.cos(a1) * upperLen;
        const a2 = a1 + rad(custom.bend ?? 22);
        const hx = ex + Math.sin(a2) * s * foreLen;
        const hy = ey + Math.cos(a2) * foreLen;
        return { pts: [S, [ex, ey], [hx, hy]], front: custom.front ?? custom.angle > 35 };
      }
    }
    if (pose === "panic") {
      return { pts: [S, [tcx + s * (1.15 * T.a + 10 * u), S[1] - 0.22 * HH], [tcx + s * (1.25 * T.a + 18 * u), S[1] - 0.58 * HH]], front };
    }
    if (s > 0 && pose === "wave") {
      return { pts: [S, [tcx + 1.12 * T.a + 10 * u, S[1] - 0.2 * HH], [tcx + 1.2 * T.a + 16 * u, S[1] - 0.56 * HH]], front };
    }
    if (s > 0 && pose === "point") {
      return { pts: [S, [tcx + 1.25 * T.a + 18 * u, S[1] + 0.05 * HH], [tcx + 1.55 * T.a + 32 * u, S[1] - 0.04 * HH]], front: true };
    }
    if (s > 0 && pose === "think") {
      return { pts: [S, [tcx + 1.12 * T.a + 8 * u, S[1] + 0.38 * HH], [tcx + 0.35 * T.a, chin + 0.04 * HH]], front: true };
    }
    if (s > 0 && (pose === "hold" || prop !== "none")) {
      return { pts: [S, [tcx + 1.05 * T.a + 6 * u, S[1] + 0.42 * HH], [tcx + 0.65 * T.a, S[1] + 0.34 * HH]], front: true };
    }
    const ex = tcx + s * (1.1 * T.a + 4 * u);
    const hx = ex + s * 2 * u - s * 6 * u * Math.max(0, sw * s) + s * 4 * u * Math.max(0, -sw * s);
    return { pts: [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.02 * HH]], front };
  };

  const arms = [makeArm(-1, false), makeArm(1, pose === "hold" || pose === "point" || pose === "think" || prop !== "none")];
  const drawArm = (a: { pts: [P2, P2, P2] }) => {
    const s: 1 | -1 = a === arms[0] ? -1 : 1;
    const custom = s < 0 ? armL : armR;
    const raised = a.pts[2][1] < a.pts[0][1] - 0.1 * HH;
    let grip: HandShape = "relaxed";
    if (custom?.grip) grip = custom.grip;
    else if (s > 0 && pose === "point") grip = "point";
    else if (s > 0 && pose === "wave") grip = "spread";
    else if (pose === "panic") grip = "spread";
    else if (s > 0 && (pose === "hold" || prop !== "none")) grip = "grip";
    else if (s > 0 && pose === "think") grip = "fist";
    else if (raised) grip = "open";
    drawArmLimb(p, a.pts, {
      u,
      limbW: 5.3,
      sleeve: armCol,
      skin,
      side: s,
      hand: grip,
      wristBend: custom?.wristBend,
      flutter: custom?.flutter ?? (grip === "spread" ? 0.5 * Math.sin(phase * two * 3) : 0),
    });
  };

  for (const a of arms) if (!a.front) drawArm(a);

  // Torso fill + optional tie/coat/apron + variable-width inkRing
  p.gradFill(tp, bodyColor, mul(bodyColor, SH_CLOTH), light);
  p.clip(tp, () => {
    if (outfit.coat) {
      const vx = tcx + (side ? 10 * u : 2 * u * facing);
      p.poly(
        [[vx - 14 * u, chin - 0.1 * HH], [vx + 14 * u, chin - 0.1 * HH], [vx + 4 * u, chin + 0.45 * HH], [vx - 4 * u, chin + 0.45 * HH]],
        outfit.top,
        1.8 * u
      );
    }
    if (outfit.tie) {
      const tx = tcx + (side ? 8 * u : 2 * u * facing);
      p.poly(
        [[tx - 3.5 * u, chin + 0.05 * HH], [tx + 3.5 * u, chin + 0.05 * HH], [tx + 5 * u, chin + 0.55 * HH], [tx, chin + 0.65 * HH], [tx - 5 * u, chin + 0.55 * HH]],
        outfit.tie,
        1.5 * u
      );
    }
    if (outfit.apron) {
      p.poly(
        [[tcx - 0.75 * T.a, chin + 0.35 * HH], [tcx + 0.75 * T.a, chin + 0.35 * HH], [tcx + 0.85 * T.a, torsoBot + 0.05 * HH], [tcx - 0.85 * T.a, torsoBot + 0.05 * HH]],
        outfit.apron,
        2 * u
      );
    }
    if (outfit.badge) {
      p.poly(
        [[tcx + 12 * u, chin + 0.35 * HH], [tcx + 22 * u, chin + 0.35 * HH], [tcx + 22 * u, chin + 0.52 * HH], [tcx + 12 * u, chin + 0.52 * HH]],
        "#e0f2fe",
        1.5 * u
      );
    }
  });
  p.inkRing(tp, ow, thick);

  for (const a of arms) {
    if (a.front) {
      drawArm(a);
      drawProp(p, prop, a.pts[2][0], a.pts[2][1], u);
    }
  }

  // ---- Head ----
  const Ah = A + headTilt;
  const [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;

  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  drawHairOrHat(p, outfit, hp, H, 300, hc, light, ow, facing, side, hatTilt);

  const F = FACE[expr];
  const mouthK = resolveMouth(F.mouth, mouthOverride);
  const brim = outfit.hair === "cap";

  if (side) {
    const ex = 300 + 27 * u;
    const ey = hc;
    const k = eyeKind(F.eye[1], lid);
    drawEye(p, k, ex, ey, u, 1, 0.6, skin);
    const by = ey - (brim ? 17 : 20) * u;
    if (k === "shock" || k === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [ex + 8 * u, by + F.brow[0] * u], [ex - 7 * u, by - u + F.brow[1] * u], 5 * u, 2.5 * u);
    p.stroke([[300 + 44 * u, hc + 4 * u], [300 + 47.5 * u, hc + 9 * u], [300 + 43 * u, hc + 10 * u]], 3 * u);
    drawMouth(p, mouthK, 300 + 33 * u, hc + 21 * u, u, 0.62);
  } else {
    const fx = 300 + 7 * u * facing;
    const ex = (F.eye[0] === "shock" ? 12 : 13) * u;
    const ey = hc;
    for (const s of [-1, 1]) {
      const x = fx + s * ex;
      const k = eyeKind(F.eye[(facing ? s === facing : s > 0) ? 1 : 0], lid);
      drawEye(p, k, x, ey, u, s, look, skin);
      const by = ey - (brim ? 17 : 20) * u;
      if (k === "shock" || k === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
      else taper(p, [x - s * 8.5 * u, by + F.brow[0] * u], [x + s * 8.5 * u, by + F.brow[1] * u], 5 * u, 2.5 * u);
      if (outfit.glasses) {
        p.ell(x, ey, 11.5 * u, 9.5 * u, null, 2.2 * u);
      }
    }
    if (outfit.glasses) {
      p.stroke([[fx - ex + 11.5 * u, ey], [fx + ex - 11.5 * u, ey]], 2.2 * u);
    }
    const mx = 300 + 8 * u * facing;
    const my = hc + 20 * u;
    drawMouth(p, mouthK, mx, my, u);
    if (outfit.facialHair === "moustache") {
      for (const s of [-1, 1]) {
        taper(p, [mx + s * 1.5 * u, hc + 12.5 * u], [mx + s * 15 * u, hc + 15 * u], 4.5 * u, 1.6 * u, outfit.hairColor ?? "#3a2820");
      }
    }
    if (expr === "nervous") {
      p.ell(300 + 40 * u * (facing || 1), hc - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
    }
  }

  drawReaction(p, reaction, reactionPhase, 300, hc, H, u, facing);

  p.rot = null;
}
