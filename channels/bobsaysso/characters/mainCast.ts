import {
  Pen,
  INK,
  mul,
  shade,
  mix,
  blobPts,
  headBlob,
  thickAngle,
  type Blob,
  type BobArmPose,
  type BobExpr,
  type BobPose,
  type BobReaction,
  drawArmLimb,
  evalMotion,
  type MotionId,
  type ArmAng,
  type HandShape,
} from "../../../apps/renderer/src/studio";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.7];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export const MAIN_CAST_SCALES = {
  bob: 1.0,
  jack: 1.0,
  cal: 1.13,
} as const;

export interface MainCastOpts {
  view?: "front" | "side";
  pose?: BobPose;
  expr?: BobExpr;
  mouthOverride?: "closed" | "mid" | "open" | "o";
  phase?: number;
  blink?: boolean | number;
  look?: number;
  tilt?: number;
  lean?: number;
  headTilt?: number;
  hatTilt?: number;
  squash?: number;
  bounce?: number;
  armL?: BobArmPose;
  armR?: BobArmPose;
  reaction?: BobReaction;
  reactionPhase?: number;
  facing?: -1 | 0 | 1;
  light?: number;
  /** Procedural body motion (works in both front and side view). See StudioMotions.ts */
  motion?: MotionId;
  /** cyclic motions: phase in cycles; one-shots: progress 0..1. Use motionProgress(). */
  motionT?: number;
}

type CastId = "bob" | "jack" | "cal";

interface CastSpec {
  id: CastId;
  seed: number;
  headA: number;
  headB: number;
  egg: number;
  torsoLen: number;
  legsLen: number;
  torsoW: number;
  limbW: number;
  skin: string;
  skinShade: C3;
  hairColor: string;
  hairHighlight: string;
  topColor: string;
  undershirt: string;
  pantsColor: string;
  shoeColor: string;
}

const CAST_SPECS: Record<CastId, CastSpec> = {
  bob: {
    id: "bob",
    seed: 12,
    headA: 124,
    headB: 112,
    egg: 0.22,
    torsoLen: 1.12,
    legsLen: 1.36,
    torsoW: 0.96,
    limbW: 5.8,
    skin: "#FDEBD8",
    skinShade: [0.95, 0.84, 0.82],
    hairColor: "#4E3324",
    hairHighlight: "#6B4835",
    topColor: "#3B6E8C",
    undershirt: "#F6EFE2",
    pantsColor: "#283548",
    shoeColor: "#B83A2D",
  },
  jack: {
    id: "jack",
    seed: 24,
    headA: 102,
    headB: 116,
    egg: 0.03,
    torsoLen: 1.08,
    legsLen: 1.40,
    torsoW: 0.58,
    limbW: 4.5,
    skin: "#C9956B",
    skinShade: [0.84, 0.73, 0.68],
    hairColor: "#1F1716",
    hairHighlight: "#362826",
    topColor: "#D6912E",
    undershirt: "#2B303A",
    pantsColor: "#23262E",
    shoeColor: "#F1F5F9",
  },
  cal: {
    id: "cal",
    seed: 36,
    headA: 112,
    headB: 119,
    egg: 0.08,
    torsoLen: 1.14,
    legsLen: 1.54,
    torsoW: 0.78,
    limbW: 5.2,
    skin: "#ECC7A4",
    skinShade: [0.89, 0.79, 0.76],
    hairColor: "#231B1A",
    hairHighlight: "#3B2E2C",
    topColor: "#3F6B4E",
    undershirt: "#C9CFD8",
    pantsColor: "#6E5B45",
    shoeColor: "#382821",
  },
};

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
  skin: string,
  eyeScale = 1
) => {
  const lx = x + look * 3 * u;
  const lw = 3.8 * u;
  const es = eyeScale;
  switch (kind) {
    case "dot":
      p.ell(lx, ey, 3.8 * u * es, 5.5 * u * es, INK, 0);
      break;
    case "small":
      p.ell(lx, ey, 3 * u * es, 4.4 * u * es, INK, 0);
      break;
    case "lid":
      p.ell(lx, ey - u, 7 * u * es, 6 * u * es, INK, 0, 0, 180);
      p.stroke([[x - 9 * u * es, ey - u], [x + 9 * u * es, ey - u]], lw);
      break;
    case "slit":
      p.ell(lx, ey, 7 * u * es, 2.6 * u * es, INK, 0, 0, 180);
      p.stroke([[x - 9 * u * es, ey], [x + 9 * u * es, ey]], lw);
      break;
    case "happy":
      p.arc(x, ey + 3 * u, 8 * u * es, 6 * u * es, 200, 340, lw);
      break;
    case "dash":
      p.stroke([[x - 8.5 * u * es, ey], [x + 8.5 * u * es, ey]], lw);
      break;
    case "shock":
    case "shockHalf":
      p.ell(x, ey, 11 * u * es, 11 * u * es, WHITE, 2.6 * u);
      p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u * es);
      if (kind === "shockHalf") {
        p.ell(x, ey, 11 * u * es, 11 * u * es, skin, 0, 180, 360);
        p.stroke([[x - 11 * u * es, ey], [x + 11 * u * es, ey]], 2.6 * u);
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

const drawCastHair = (
  p: Pen,
  spec: CastSpec,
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
  const hatRad = rad(hatTiltDeg);
  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const crown = hc - H.b;
  const s = facing || 1;

  if (spec.id === "bob") {
    // Tousled side-swept chestnut hair with layered fringe tufts & sideburns
    const cut = crown + 0.34 * HH;
    const keep = (x: number, y: number) => y < cut || (side && x < cx - 8 * u && y < hc + 0.4 * H.b);
    const n = hp.length;
    const startIdx = Math.max(
      0,
      hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
    );
    let arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
      .filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.07, hc + (y - hc) * 1.07 - 3 * u] as P2);

    // Tousled top crest + swept fringe
    if (arc.length >= 3) {
      const [x0, y0] = arc[arc.length - 1];
      const [x1, y1] = arc[0];
      arc.push(
        [x0 - 8 * u * s, y0 + 7 * u],
        [cx + s * 14 * u, cut + 6 * u],
        [cx - s * 4 * u, cut - 3 * u],
        [cx - s * 20 * u, cut + 5 * u],
        [x1 + 6 * u * s, y1 + 6 * u]
      );
      if (hatRad) arc = rotPts(arc, hatRad, cx, hc);
      p.shadedFill(arc, spec.hairColor, mul(spec.hairColor, SH_FELT), light, H.a, 0.35);
      p.poly(arc, null, ow * 0.9);
      // Warm hair highlight tuft on top
      const hi = rotPts(
        [[cx - 12 * u, crown + 6 * u], [cx + 4 * u, crown - 2 * u], [cx + 18 * u, crown + 7 * u]],
        hatRad,
        cx,
        hc
      );
      p.stroke(hi, 3.2 * u, spec.hairHighlight);
    }
  } else if (spec.id === "jack") {
    // Crisp modern short tapered fade with textured dark curls/puffs on top
    const fadeTop = crown + 0.22 * HH;
    let baseCap: P2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const ang = Math.PI + t * Math.PI;
      const rx = H.a * 0.96;
      const ry = H.b * 0.45;
      baseCap.push([cx + Math.cos(ang) * rx, fadeTop - 2 * u + Math.sin(ang) * ry]);
    }
    // Textured curl puffs along crown
    const puffs: P2[] = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const px = cx - H.a * 0.86 + t * H.a * 1.72;
      const py = crown + 4 * u + Math.abs(t - 0.5) * 14 * u;
      puffs.push([px, py]);
    }
    if (hatRad) baseCap = rotPts(baseCap, hatRad, cx, hc);
    p.shadedFill(baseCap, spec.hairColor, mul(spec.hairColor, SH_FELT), light, H.a, 0.3);
    p.poly(baseCap, null, ow * 0.85);
    const rotPuffs = hatRad ? rotPts(puffs, hatRad, cx, hc) : puffs;
    for (let i = 0; i < rotPuffs.length; i++) {
      const [px, py] = rotPuffs[i];
      p.ell(px, py, 9.5 * u, 8.5 * u, spec.hairColor, ow * 0.55);
    }
    // Crisp straight hairline edge
    const line = rotPts(
      [[cx - H.a * 0.85, fadeTop - 1 * u], [cx + H.a * 0.85, fadeTop - 1 * u]],
      hatRad,
      cx,
      hc
    );
    p.stroke(line, 2.8 * u, INK);
  } else {
    // Cal: Tall wavy swept-back dark espresso undercut with dynamic crest
    const cut = crown + 0.29 * HH;
    let crest: P2[] = [
      [cx - H.a * 0.94, cut + 4 * u],
      [cx - H.a * 0.98, crown + 6 * u],
      [cx - H.a * 0.52, crown - 17 * u],
      [cx + H.a * 0.08, crown - 22 * u],
      [cx + H.a * 0.68, crown - 11 * u],
      [cx + H.a * 0.98, crown + 4 * u],
      [cx + H.a * 0.92, cut + 2 * u],
      [cx + H.a * 0.36, cut - 5 * u],
      [cx - H.a * 0.12, cut + 2 * u],
      [cx - H.a * 0.58, cut - 4 * u],
    ];
    if (hatRad) crest = rotPts(crest, hatRad, cx, hc);
    p.shadedFill(crest, spec.hairColor, mul(spec.hairColor, SH_FELT), light, H.a, 0.35);
    p.poly(crest, null, ow * 0.9);
    const wave = rotPts(
      [[cx - H.a * 0.42, crown - 4 * u], [cx + H.a * 0.06, crown - 12 * u], [cx + H.a * 0.52, crown - 3 * u]],
      hatRad,
      cx,
      hc
    );
    p.stroke(wave, 2.8 * u, spec.hairHighlight);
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
        [[dx, dropY - 10 * u], [dx + 6 * u, dropY + 2 * u], [dx + 4 * u, dropY + 9 * u], [dx - 4 * u, dropY + 9 * u], [dx - 6 * u, dropY + 2 * u]],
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
          [[cx + Math.cos(ang) * r0, hc + Math.sin(ang) * r0], [cx + Math.cos(ang) * r1, hc + Math.sin(ang) * r1]],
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
        p.stroke([[zx - sz, zy - sz], [zx + sz, zy - sz], [zx - sz, zy + sz], [zx + sz, zy + sz]], 3 * u, "#93c5fd");
      }
      break;
    }
    case "idea": {
      const iy = hc - H.b - 22 * u + bob;
      p.ell(cx, iy, 11 * u, 12 * u, "#fef08a", 2.4 * u);
      p.poly([[cx - 5 * u, iy + 11 * u], [cx + 5 * u, iy + 11 * u], [cx + 4 * u, iy + 17 * u], [cx - 4 * u, iy + 17 * u]], "#94a3b8", 2 * u);
      break;
    }
  }
};

function drawCastMember(p: Pen, spec: CastSpec, opts: MainCastOpts = {}): void {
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
    facing: facingOpt = 0,
    light = rad(-120),
  } = opts;

  const side = view === "side";
  const mo = opts.motion ? evalMotion(opts.motion, opts.motionT ?? 0) : null;
  const facing = mo && !side && mo.headTurn ? mo.headTurn : facingOpt;
  const lid = blink === true ? 1 : Number(blink) || 0;
  const two = Math.PI * 2;
  const sq = clamp(squash + (mo ? mo.squash + (side ? 0 : mo.pitch * 0.0012) : 0), -0.25, 0.25);

  const baseH = headBlob(spec.seed, spec.headA, side ? 1 : facing);
  const H: Blob = {
    ...baseH,
    a: spec.headA * (1 + sq * 0.35),
    b: spec.headB * (1 - sq * 0.45),
    asym: side ? 0.12 : baseH.asym,
    egg: spec.id === "bob" ? -0.05 : spec.id === "jack" ? 0.08 : 0.02,
  };

  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const sole = 975 - bounce - (mo ? mo.bounce * HH : 0);
  const vScale = 1 - sq;
  const tall = (1 + spec.torsoLen * vScale + spec.legsLen * vScale) * HH;
  const bob = pose === "walk" ? 0.018 * tall * Math.cos(2 * two * phase) : 0;
  const hipDropPx = mo ? mo.hipDrop * HH : 0;
  const torsoBot = (pose === "sit" ? sole - 0.2 * HH * vScale : sole - spec.legsLen * vScale * HH + bob) + hipDropPx;
  const chin = torsoBot - spec.torsoLen * vScale * HH;
  const hc = chin - H.b + (mo ? mo.headDrop * HH + (side ? 0 : mo.headPitch * 0.0035 * HH) : 0);
  const hipY = torsoBot - 0.12 * HH * vScale;
  const thick = thickAngle(light);
  const ow = 4.9 * u;

  const legCol = mix(spec.pantsColor, INK, 0.48);
  const farLegCol = mix(spec.pantsColor, INK, 0.68);
  const armCol = mix(spec.topColor, INK, 0.42);

  // ---- Stick Legs + Detailed Sneakers ----
  p.rot = null;
  const drawShoe = (fx: number, fy: number, s: number) => {
    const dir = side ? 1 : s;
    if (spec.id === "bob") {
      // Chunky red-and-white sneaker
      p.poly(
        [[fx - dir * 4 * u, fy - 4 * u], [fx + dir * 14 * u, fy - 3 * u], [fx + dir * 15 * u, fy + 2 * u], [fx - dir * 4 * u, fy + 2 * u]],
        spec.shoeColor,
        2 * u
      );
      p.stroke([[fx - dir * 4 * u, fy + 2 * u], [fx + dir * 15 * u, fy + 2 * u]], 2.8 * u, "#f8fafc");
    } else if (spec.id === "jack") {
      // High-top white sneaker with dark ankle cuff
      p.stroke([[fx, fy - 6 * u], [fx, fy]], spec.limbW * u, INK);
      p.poly(
        [[fx - dir * 3 * u, fy - 3 * u], [fx + dir * 12 * u, fy - 2 * u], [fx + dir * 13 * u, fy + 2 * u], [fx - dir * 3 * u, fy + 2 * u]],
        spec.shoeColor,
        2 * u
      );
      p.stroke([[fx - dir * 3 * u, fy - 3 * u], [fx + dir * 4 * u, fy - 3 * u]], 2.2 * u, INK);
    } else {
      // Cal: Clean espresso boot/sneaker
      p.poly(
        [[fx - dir * 3.5 * u, fy - 4.5 * u], [fx + dir * 13 * u, fy - 3 * u], [fx + dir * 14 * u, fy + 2 * u], [fx - dir * 3.5 * u, fy + 2 * u]],
        spec.shoeColor,
        2 * u
      );
    }
  };

  if (mo) {
    // Motion legs: two-bone IK from the (possibly dropped) hip to a posed foot
    const restLen = (spec.legsLen * vScale - 0.12 * vScale) * HH - 4 * u;
    const seg = (restLen * 0.985) / 2;
    const stanceWm = spec.id === "bob" ? 19 : spec.id === "jack" ? 13 : 17;
    for (const s of [-1, 1] as const) {
      const lg = s < 0 ? mo.legL : mo.legR;
      const hx = 300 + (side ? s * 4 * u : s * (stanceWm * 0.72) * u);
      const fx = side ? 300 + s * 3 * u + lg.fwd * HH : 300 + s * stanceWm * u + s * lg.out * HH;
      const fy = sole - 4 * u - lg.lift * HH;
      let dx = fx - hx;
      let dy = fy - hipY;
      let D = Math.hypot(dx, dy) || 1;
      const maxD = seg * 2 * 0.999;
      const fxc = D > maxD ? hx + (dx / D) * maxD : fx;
      const fyc = D > maxD ? hipY + (dy / D) * maxD : fy;
      dx = fxc - hx;
      dy = fyc - hipY;
      D = Math.hypot(dx, dy) || 1;
      const hh = Math.sqrt(Math.max(0, seg * seg - (D / 2) * (D / 2)));
      let nx = -dy / D;
      let ny = dx / D;
      const bendDir: P2 = side ? [1, 0.25] : [s * 0.7, 0.1];
      if (nx * bendDir[0] + ny * bendDir[1] < 0) {
        nx = -nx;
        ny = -ny;
      }
      const k: P2 = [hx + dx / 2 + nx * hh, hipY + dy / 2 + ny * hh];
      p.stroke(curve([hx, hipY], k, [fxc, fyc]), spec.limbW * u, side && s < 0 ? farLegCol : legCol);
      drawShoe(fxc, fyc, s);
    }
  } else if (pose === "sit") {
    for (const s of [-1, 1]) {
      const h: P2 = [300 + s * (spec.torsoW * 16) * u, hipY];
      const k: P2 = [300 + s * 34 * u, hipY + 0.2 * HH];
      const f: P2 = [300 + s * 42 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), spec.limbW * u, legCol);
      drawShoe(f[0], f[1], s);
    }
  } else {
    const L = pose === "walk" ? 36 : 0;
    const stanceW = spec.id === "bob" ? 19 : spec.id === "jack" ? 13 : 17;
    for (const [s, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = L ? Math.max(0, Math.sin(two * (phase + ph))) * L : 0;
      const hx = 300 + (side ? s * 4 * u : s * (stanceW * 0.72) * u);
      const fx = 300 + (side ? Math.sin(two * (phase + ph)) * 34 * u * (pose === "walk" ? 1 : 0.1) : s * stanceW * u);
      const fy = sole - 4 * u - up;
      const kx = (hx + fx) / 2 + (side ? 6 * u : s * (1.5 * u + up * 0.16));
      const ky = (hipY + fy) / 2 - up * 0.08;
      p.stroke(curve([hx, hipY], [kx, ky], [fx, fy]), spec.limbW * u, side && s < 0 ? farLegCol : legCol);
      drawShoe(fx, fy, s);
    }
  }

  // ---- Upper Body ----
  const sway = pose === "walk" ? 1.2 * Math.sin(two * phase) : 0;
  const A = tilt + lean + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;

  const T: Blob = {
    a: (side ? 0.32 * W : ((spec.torsoW / 2) * W) / 1.06) * (1 + sq * 0.75),
    b: 0.5 * (torsoBot - (chin - 0.22 * HH)),
    nTop: 2.2,
    nBot: 2.6,
    egg: spec.egg,
    asym: side ? 0.06 : 0.03 * facing,
    rot: 0,
    noise: 0.005,
    seed: spec.seed + 7,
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
      if (custom.elbow && custom.hand) return { pts: [S, custom.elbow, custom.hand], front: custom.front ?? front };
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
    const ex = tcx + s * (1.12 * T.a + 4 * u);
    const hx = ex + s * 2 * u - s * 6 * u * Math.max(0, sw * s) + s * 4 * u * Math.max(0, -sw * s);
    return { pts: [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.02 * HH]], front };
  };

  const arms = [makeArm(-1, false), makeArm(1, pose === "point" || pose === "think")];
  const drawArm = (a: { pts: [P2, P2, P2] }, isLeft: boolean) => {
    const s: 1 | -1 = isLeft ? -1 : 1;
    const custom = isLeft ? armL : armR;
    const raised = a.pts[2][1] < a.pts[0][1] - 0.1 * HH;
    let grip: HandShape = "relaxed";
    if (custom?.grip) grip = custom.grip;
    else if (s > 0 && pose === "point") grip = "point";
    else if (s > 0 && pose === "wave") grip = "spread";
    else if (pose === "panic") grip = "spread";
    else if (s > 0 && pose === "think") grip = "fist";
    else if (raised) grip = "open";
    const cuff =
      spec.id === "bob" ? mix(spec.topColor, "#F6EFE2", 0.28) : spec.id === "jack" ? "#28242E" : shade(spec.topColor, 0.72);
    drawArmLimb(p, a.pts, {
      u,
      limbW: spec.limbW + 0.2,
      sleeve: armCol,
      skin: spec.skin,
      side: s,
      hand: grip,
      wristBend: custom?.wristBend,
      flutter: custom?.flutter ?? (grip === "spread" ? 0.5 * Math.sin(phase * two * 3) : 0),
      cuff,
    });
    // Cal's wristwatch on left wrist
    if (spec.id === "cal" && isLeft) {
      const [hx, hy] = a.pts[2];
      const [ex, ey] = a.pts[1];
      const wx = hx + (ex - hx) * 0.24;
      const wy = hy + (ey - hy) * 0.24;
      p.dot(wx, wy, 4.6 * u, "#241726");
      p.dot(wx, wy, 2.6 * u, "#d4a84f");
    }
  };
  for (let i = 0; i < arms.length; i++) if (!arms[i].front) drawArm(arms[i], i === 0);

  // ---- Layered Torso Outfit Details ----
  p.gradFill(tp, spec.topColor, mul(spec.topColor, SH_CLOTH), light);
  p.clip(tp, () => {
    const vx = tcx + (side ? 8 * u : 3 * u * facing);
    if (spec.id === "bob") {
      // Open zip-up hoodie showing cream tee + horizontal chest stripe + drawstrings + kangaroo pocket
      p.poly(
        [[vx - 11 * u, chin - 0.05 * HH], [vx + 11 * u, chin - 0.05 * HH], [vx + 9 * u, torsoBot + 0.04 * HH], [vx - 9 * u, torsoBot + 0.04 * HH]],
        spec.undershirt,
        1.8 * u
      );
      p.stroke([[vx - 10 * u, chin + 0.36 * HH], [vx + 10 * u, chin + 0.36 * HH]], 4 * u, "#B83A2D");
      // Hoodie drawstrings
      p.stroke([[vx - 7 * u, chin + 0.05 * HH], [vx - 8 * u, chin + 0.28 * HH]], 2 * u, "#F6EFE2");
      p.stroke([[vx + 7 * u, chin + 0.05 * HH], [vx + 8 * u, chin + 0.28 * HH]], 2 * u, "#F6EFE2");
      // Kangaroo pocket seams
      p.stroke([[tcx - 0.72 * T.a, torsoBot - 0.22 * HH], [vx - 10 * u, torsoBot - 0.26 * HH]], 1.8 * u, shade(spec.topColor, 0.7));
      p.stroke([[tcx + 0.72 * T.a, torsoBot - 0.22 * HH], [vx + 10 * u, torsoBot - 0.26 * HH]], 1.8 * u, shade(spec.topColor, 0.7));
    } else if (spec.id === "jack") {
      // Mustard bomber jacket with dark charcoal collar/hem trim, zip line, and chest pocket
      p.poly(
        [[vx - 8 * u, chin - 0.06 * HH], [vx + 8 * u, chin - 0.06 * HH], [vx + 6 * u, chin + 0.24 * HH], [vx - 6 * u, chin + 0.24 * HH]],
        spec.undershirt,
        1.6 * u
      );
      p.stroke([[vx, chin + 0.22 * HH], [vx, torsoBot + 0.02 * HH]], 2.2 * u, "#28242E");
      p.stroke([[tcx - T.a, torsoBot - 0.06 * HH], [tcx + T.a, torsoBot - 0.06 * HH]], 6.5 * u, "#28242E");
      // Chest pocket flap
      p.poly(
        [[vx + 9 * u, chin + 0.3 * HH], [vx + 20 * u, chin + 0.3 * HH], [vx + 20 * u, chin + 0.44 * HH], [vx + 9 * u, chin + 0.44 * HH]],
        shade(spec.topColor, 0.86),
        1.5 * u
      );
    } else {
      // Cal: Forest-olive utility overshirt with collar lapels, button placket, and pocket
      p.poly(
        [[vx - 9 * u, chin - 0.05 * HH], [vx + 9 * u, chin - 0.05 * HH], [vx + 5 * u, chin + 0.28 * HH], [vx - 5 * u, chin + 0.28 * HH]],
        spec.undershirt,
        1.6 * u
      );
      p.stroke([[vx, chin + 0.26 * HH], [vx, torsoBot + 0.02 * HH]], 2 * u, shade(spec.topColor, 0.72));
      for (let b = 0; b < 3; b++) {
        p.dot(vx, chin + (0.36 + b * 0.19) * HH, 2.1 * u, "#f1f5f9");
      }
      p.poly(
        [[vx + 9 * u, chin + 0.32 * HH], [vx + 22 * u, chin + 0.32 * HH], [vx + 22 * u, chin + 0.48 * HH], [vx + 9 * u, chin + 0.48 * HH]],
        shade(spec.topColor, 0.88),
        1.5 * u
      );
    }
  });
  p.inkRing(tp, ow, thick);

  for (let i = 0; i < arms.length; i++) if (arms[i].front) drawArm(arms[i], i === 0);

  // ---- Head & Distinct Facial Features ----
  const Ah = A + headTilt;
  const [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;

  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, spec.skin, mul(spec.skin, spec.skinShade), light, H.a);
  p.inkRing(hp, ow, thick);
  drawCastHair(p, spec, hp, H, 300, hc, light, ow, facing, side, hatTilt);

  const F = FACE[expr];
  const mouthK = resolveMouth(F.mouth, mouthOverride);

  if (side) {
    const ex = 300 + 27 * u;
    const ey = hc;
    const k = eyeKind(F.eye[1], lid);
    drawEye(p, k, ex, ey, u, 1, 0.6, spec.skin, spec.id === "bob" ? 1.06 : 0.96);
    const by = ey - 20 * u;
    if (k === "shock" || k === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [ex + 8 * u, by + F.brow[0] * u], [ex - 7 * u, by - u + F.brow[1] * u], 5 * u, 2.5 * u);
    p.stroke([[300 + 44 * u, hc + 4 * u], [300 + 47.5 * u, hc + 9 * u], [300 + 43 * u, hc + 10 * u]], 3 * u);
    drawMouth(p, mouthK, 300 + 33 * u, hc + 21 * u, u, 0.62);
  } else {
    const fx = 300 + 7 * u * facing;
    const ex = (spec.id === "bob" ? 14.5 : spec.id === "jack" ? 12.2 : 13.5) * u;
    const ey = hc + (spec.id === "cal" ? -2 * u : 0);
    const eyeScale = spec.id === "bob" ? 1.08 : spec.id === "jack" ? 0.94 : 1.0;

    // Bob's subtle warm cheek blush
    if (spec.id === "bob") {
      p.ell(fx - 22 * u, ey + 13 * u, 7.5 * u, 4.2 * u, "#f3a89c", 0);
      p.ell(fx + 22 * u, ey + 13 * u, 7.5 * u, 4.2 * u, "#f3a89c", 0);
    }

    for (const s of [-1, 1]) {
      const x = fx + s * ex;
      const k = eyeKind(F.eye[(facing ? s === facing : s > 0) ? 1 : 0], lid);
      drawEye(p, k, x, ey, u, s, look, spec.skin, eyeScale);
      const by = ey - (spec.id === "cal" ? 17.5 : 19.5) * u;
      const browThick = spec.id === "cal" ? 5.6 * u : spec.id === "jack" ? 4.4 * u : 4.8 * u;
      if (k === "shock" || k === "shockHalf") {
        p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
      } else {
        taper(p, [x - s * 8.5 * u, by + F.brow[0] * u], [x + s * 8.5 * u, by + F.brow[1] * u], browThick, 2.5 * u);
      }
      // Jack's rectangular dark-framed glasses
      if (spec.id === "jack") {
        const gw = 11.2 * u;
        const gh = 8.8 * u;
        p.poly(
          [[x - gw, ey - gh], [x + gw, ey - gh], [x + gw, ey + gh], [x - gw, ey + gh]],
          null,
          2.8 * u
        );
        p.stroke([[x - gw + 2.8 * u, ey - gh + 2.4 * u], [x - gw + 6.5 * u, ey - gh + 2.4 * u]], 1.8 * u, WHITE);
      }
    }
    if (spec.id === "jack") {
      p.stroke([[fx - ex + 11.2 * u, ey - 2 * u], [fx + ex - 11.2 * u, ey - 2 * u]], 2.8 * u, INK);
    }

    // Distinct noses per character
    const nx = fx + 2 * u * (facing || 0);
    if (spec.id === "bob") {
      // Friendly rounded button nose
      p.arc(nx, hc + 8 * u, 4.5 * u, 3.2 * u, 200, 20, 2.5 * u, INK);
    } else if (spec.id === "jack") {
      // Straight angular nose bridge
      p.stroke([[nx, hc - 1 * u], [nx + (facing || 1) * 3.5 * u, hc + 9 * u], [nx - (facing || 1) * 1.5 * u, hc + 10 * u]], 2.4 * u, INK);
    } else {
      // Cal: Angled prominent nose
      p.stroke([[nx - (facing || 1) * 1 * u, hc - 2 * u], [nx + (facing || 1) * 4.8 * u, hc + 8 * u], [nx, hc + 10.5 * u]], 2.7 * u, INK);
    }

    const mx = 300 + 8 * u * facing;
    const my = hc + 21 * u;
    drawMouth(p, mouthK, mx, my, u, spec.id === "bob" ? 1.06 : 0.96);

    // Distinct facial hair / chin detail
    if (spec.id === "bob") {
      // Subtle chin stubble dots
      for (const [ox, oy] of [[-8, 30], [0, 32], [8, 30], [-4, 34], [5, 34]] as const) {
        p.dot(mx + ox * u, hc + oy * u, 1.3 * u, "#6b4f3f");
      }
    } else if (spec.id === "jack") {
      // Neat chin goatee / soul-patch
      p.poly(
        [[mx - 5 * u, hc + 28 * u], [mx + 5 * u, hc + 28 * u], [mx + 2 * u, hc + 37 * u], [mx - 2 * u, hc + 37 * u]],
        "#1D1514",
        0
      );
    } else {
      // Cal: Subtle cleft-chin mark
      p.stroke([[mx, hc + 31 * u], [mx, hc + 35.5 * u]], 2.2 * u, mul(spec.skin, [0.7, 0.65, 0.65]));
    }
  }

  drawReaction(p, reaction, reactionPhase, 300, hc, H, u, facing);
  p.rot = null;
}

export function drawBob(p: Pen, opts: MainCastOpts = {}): void {
  drawCastMember(p, CAST_SPECS.bob, opts);
}

export function drawJack(p: Pen, opts: MainCastOpts = {}): void {
  drawCastMember(p, CAST_SPECS.jack, opts);
}

export function drawCal(p: Pen, opts: MainCastOpts = {}): void {
  drawCastMember(p, CAST_SPECS.cal, opts);
}
