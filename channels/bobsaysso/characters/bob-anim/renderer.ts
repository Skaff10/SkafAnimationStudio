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
  type BobReaction,
} from "../../../../apps/renderer/src/studio";
import { BOB_COLORS, BOB_PROPORTIONS, getHipRoot, getShoulderRoot } from "./proportions";
import { solveTwoBoneIK } from "./ik";
import type { BobFacePose, BobSkeletonPose, CastId, HandShape, P2 } from "./types";

interface CastRigPalette {
  id: CastId;
  seed: number;
  headA: number;
  headB: number;
  headEgg: number;
  torsoEgg: number;
  torsoWFactor: number;
  limbW: number;
  skin: string;
  skinShade: [number, number, number];
  hair: string;
  hairHighlight: string;
  top: string;
  topInside: string;
  undershirt: string;
  pants: string;
  shoe: string;
  sole: string;
  eyeScale: number;
  eyeSpanFactor: number;
  browThickFactor: number;
  hasBlushDefault: boolean;
  hasStubble: boolean;
}

const CAST_RIG_PALETTES: Record<CastId, CastRigPalette> = {
  bob: {
    id: "bob",
    seed: 12,
    headA: 124,
    headB: 112,
    headEgg: -0.05,
    torsoEgg: 0.22,
    torsoWFactor: 1.0,
    limbW: 5.8,
    skin: BOB_COLORS.skin,
    skinShade: BOB_COLORS.skinShade,
    hair: BOB_COLORS.hair,
    hairHighlight: BOB_COLORS.hairHighlight,
    top: BOB_COLORS.hoodie,
    topInside: BOB_COLORS.hoodieInside,
    undershirt: BOB_COLORS.undershirt,
    pants: BOB_COLORS.pants,
    shoe: BOB_COLORS.shoe,
    sole: BOB_COLORS.sole,
    eyeScale: 1.04,
    eyeSpanFactor: 1.0,
    browThickFactor: 1.0,
    hasBlushDefault: true,
    hasStubble: true,
  },
  jack: {
    id: "jack",
    seed: 24,
    headA: 102,
    headB: 116,
    headEgg: 0.08,
    torsoEgg: 0.03,
    torsoWFactor: 0.62,
    limbW: 4.6,
    skin: "#C9956B",
    skinShade: [0.84, 0.73, 0.68],
    hair: "#1F1716",
    hairHighlight: "#362826",
    top: "#D6912E",
    topInside: "#28242E",
    undershirt: "#2B303A",
    pants: "#23262E",
    shoe: "#F1F5F9",
    sole: "#1F2937",
    eyeScale: 0.94,
    eyeSpanFactor: 0.88,
    browThickFactor: 0.9,
    hasBlushDefault: false,
    hasStubble: false,
  },
  cal: {
    id: "cal",
    seed: 36,
    headA: 112,
    headB: 119,
    headEgg: 0.02,
    torsoEgg: 0.08,
    torsoWFactor: 0.80,
    limbW: 5.2,
    skin: "#ECC7A4",
    skinShade: [0.89, 0.79, 0.76],
    hair: "#231B1A",
    hairHighlight: "#3B2E2C",
    top: "#3F6B4E",
    topInside: "#2C4C37",
    undershirt: "#C9CFD8",
    pants: "#6E5B45",
    shoe: "#382821",
    sole: "#241726",
    eyeScale: 0.98,
    eyeSpanFactor: 0.94,
    browThickFactor: 1.18,
    hasBlushDefault: false,
    hasStubble: false,
  },
};

const SH_CLOTH: [number, number, number] = [0.64, 0.66, 0.74];
const SH_FELT: [number, number, number] = [0.62, 0.62, 0.7];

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

// ---------------- Articulated Hand Shapes ----------------
function drawHand(
  p: Pen,
  pos: P2,
  dirAngle: number,
  shape: HandShape,
  u: number,
  sideSign: -1 | 1,
  skin: string = BOB_COLORS.skin
): void {
  const [hx, hy] = pos;
  const ow = 2.0 * u;

  const local = (pts: P2[]): P2[] => rotPts(pts.map(([x, y]) => [hx + x * u, hy + y * u]), dirAngle, hx, hy);

  switch (shape) {
    case "point": {
      // Palm + extended index finger along dirAngle
      p.ell(hx, hy, 5.2 * u, 4.6 * u, skin, ow);
      const finger = local([
        [3.5, -2.0],
        [13.5, -1.6],
        [13.5, 1.4],
        [3.5, 1.8],
      ]);
      p.poly(finger, skin, ow * 0.9);
      break;
    }
    case "thumbsUp":
    case "thumbsDown": {
      const sgn = shape === "thumbsUp" ? -1 : 1;
      // Curled fist palm
      p.ell(hx, hy, 6.2 * u, 5.4 * u, skin, ow);
      // Finger crease ticks
      p.stroke([[hx - 2 * u, hy - 1 * u], [hx + 3 * u, hy - 1 * u]], 1.4 * u, INK);
      p.stroke([[hx - 2 * u, hy + 2 * u], [hx + 3 * u, hy + 2 * u]], 1.4 * u, INK);
      // Upright or downward thumb
      const thumb: P2[] = [
        [hx - 2.2 * u, hy + sgn * 3.5 * u],
        [hx - 2.0 * u, hy + sgn * 13.5 * u],
        [hx + 2.4 * u, hy + sgn * 13.5 * u],
        [hx + 2.6 * u, hy + sgn * 3.5 * u],
      ];
      p.poly(thumb, skin, ow * 0.95);
      break;
    }
    case "open": {
      // Open waving palm with 4 splayed fingers + thumb
      p.ell(hx, hy, 6.0 * u, 5.2 * u, skin, ow);
      for (const ang of [-0.55, -0.18, 0.18, 0.55]) {
        const a = dirAngle + ang;
        const fx = hx + Math.cos(a) * 11.2 * u;
        const fy = hy + Math.sin(a) * 11.2 * u;
        p.stroke([[hx + Math.cos(a) * 4 * u, hy + Math.sin(a) * 4 * u], [fx, fy]], 3.2 * u, INK);
        p.stroke([[hx + Math.cos(a) * 4 * u, hy + Math.sin(a) * 4 * u], [fx, fy]], 1.6 * u, skin);
      }
      const ta = dirAngle + sideSign * 1.15;
      p.stroke(
        [[hx + Math.cos(ta) * 3 * u, hy + Math.sin(ta) * 3 * u], [hx + Math.cos(ta) * 9.5 * u, hy + Math.sin(ta) * 9.5 * u]],
        3.2 * u,
        INK
      );
      p.stroke(
        [[hx + Math.cos(ta) * 3 * u, hy + Math.sin(ta) * 3 * u], [hx + Math.cos(ta) * 9.5 * u, hy + Math.sin(ta) * 9.5 * u]],
        1.6 * u,
        skin
      );
      break;
    }
    case "fist": {
      p.ell(hx, hy, 6.4 * u, 5.6 * u, skin, ow * 1.1);
      p.stroke([[hx - 3.5 * u, hy], [hx + 3.5 * u, hy]], 1.8 * u, INK);
      break;
    }
    case "grip": {
      p.ell(hx, hy, 6.0 * u, 5.4 * u, skin, ow);
      p.arc(hx, hy, 4.2 * u, 3.8 * u, 20, 170, 1.8 * u, INK);
      break;
    }
    case "flat": {
      const palm = local([
        [-3.5, -3.2],
        [10.5, -2.5],
        [10.5, 2.5],
        [-3.5, 3.2],
      ]);
      p.poly(palm, skin, ow);
      break;
    }
    case "relaxed":
    default: {
      p.dot(hx, hy, 5.4 * u, skin);
      p.arc(hx, hy, 5.4 * u, 5.4 * u, 0, 360, 1.9 * u, INK);
      break;
    }
  }
}

// ---------------- Parametric Face & Hair ----------------
function drawParametricEye(
  p: Pen,
  x: number,
  ey: number,
  openVal: number,
  eyeWide: number,
  pupilScale: number,
  lookX: number,
  lookY: number,
  blink: number,
  u: number,
  sideSign: number,
  cheekLift: number,
  skin: string = BOB_COLORS.skin,
  eyeScale = 1
): void {
  const effOpen = Math.max(0, openVal * (1 - blink));
  const lw = 3.8 * u;
  const lx = x + lookX * 3.2 * u;
  const ly = ey + lookY * 2.4 * u;
  const es = eyeScale;

  if (effOpen < 0.08) {
    // Closed / smiling squint
    if (cheekLift > 0.55) {
      p.arc(x, ey + 3 * u, 8.5 * u * es, 6.2 * u * es, 200, 340, lw);
    } else {
      p.stroke([[x - 8.5 * u * es, ey], [x + 8.5 * u * es, ey]], lw);
    }
    return;
  }

  if (eyeWide > 0.35 || effOpen > 1.15) {
    // Wide shocked/surprised/eye-rolling eye with white sclera
    const r = (9.0 + 3.0 * eyeWide) * u * es;
    p.ell(x, ey, r, r, BOB_COLORS.white, 2.6 * u);
    const px = x + lookX * (r * 0.45);
    const py = ey + lookY * (r * 0.48);
    p.dot(px - sideSign * 0.6 * u, py + 0.5 * u, 3.2 * u * pupilScale * es, INK);
    if (blink > 0.15) {
      p.ell(x, ey, r, r, skin, 0, 180, 360);
      p.stroke([[x - r, ey], [x + r, ey]], 2.4 * u, INK);
    }
    return;
  }

  if (effOpen < 0.72) {
    // Lidded eye (angry, disgusted, sarcastic, suspicious, sad, smirking)
    const ry = (3.4 + 4.4 * effOpen) * u * es;
    const lidY = ey - 1.6 * u;
    p.ell(lx, lidY + 0.8 * u, 5.8 * u * pupilScale * es, ry, INK, 0, 0, 180);
    p.stroke([[x - 9.0 * u * es, lidY], [x + 9.0 * u * es, lidY]], lw * 0.86);
    return;
  }

  // Open expressive cartoon eye
  p.ell(lx, ly, 4.1 * u * pupilScale * es, 5.8 * u * pupilScale * es, INK, 0);
  if (cheekLift > 0.35) {
    // Lower eyelid smile crease
    p.arc(x, ey + 7.5 * u, 7 * u * es, 2.5 * u, 200, 340, 2.0 * u, INK);
  }
}

function drawParametricMouth(
  p: Pen,
  face: BobFacePose,
  mx: number,
  my: number,
  u: number,
  scaleX = 1
): void {
  const k = face.mouthWidth * scaleX;
  const mw = 4 * u;
  const jaw = face.jawOpen;

  switch (face.mouthShape) {
    case "laugh": {
      const rx = (14.5 + 2.5 * jaw) * u * k;
      const ry = (8.5 + 4.0 * jaw) * u;
      p.ell(mx, my - 1 * u, rx, ry, BOB_COLORS.mouthDark, 0, 0, 180);
      p.clip(
        [[mx - rx, my - 1 * u], [mx + rx, my - 1 * u], [mx + rx, my + 2.5 * u], [mx - rx, my + 2.5 * u]],
        () => p.ell(mx, my - 1 * u, rx, ry, BOB_COLORS.white, 0, 0, 180)
      );
      p.ell(mx + 2 * u, my - 1 * u + 0.62 * ry, 0.42 * rx, 0.28 * ry, BOB_COLORS.tongue, 0);
      p.ell(mx, my - 1 * u, rx, ry, null, 3 * u, 0, 180);
      break;
    }
    case "grin":
    case "talking": {
      const rx = (11 + 2 * jaw) * u * k;
      const ry = (4.5 + 5.0 * jaw) * u;
      p.ell(mx, my - 1 * u, rx, ry, BOB_COLORS.mouthDark, 0, 0, 180);
      p.clip(
        [[mx - rx, my - 1 * u], [mx + rx, my - 1 * u], [mx + rx, my + 2.2 * u], [mx - rx, my + 2.2 * u]],
        () => p.ell(mx, my - 1 * u, rx, ry, BOB_COLORS.white, 0, 0, 180)
      );
      p.ell(mx, my - 1 * u, rx, ry, null, 3 * u, 0, 180);
      break;
    }
    case "smile":
      p.arc(mx, my - 3 * u, 9 * u * k, (4.5 + 1.5 * face.cheekLift) * u, 18, 162, mw);
      break;
    case "smirk":
      p.arc(mx + 1.5 * u, my - 3 * u, 7.5 * u * k, 4 * u, 10, 148, mw);
      break;
    case "frown":
    case "sad":
      p.arc(mx, my + 3.5 * u, 7.5 * u * k, (3.5 + 2.2 * jaw) * u, 200, 340, mw);
      break;
    case "shockO":
      p.ell(mx, my + 2 * u, (8 + 2.5 * jaw) * u * k, (9.5 + 3 * jaw) * u, BOB_COLORS.mouthDark, 3.2 * u);
      break;
    case "openO":
      p.ell(mx + 1.5 * u, my + 0.5 * u, 4.2 * u * k, (4.8 + 2 * jaw) * u, BOB_COLORS.mouthDark, 2.8 * u);
      break;
    case "grimace": {
      const rx = 11 * u * k;
      const ry = 4.6 * u;
      p.poly(
        [[mx - rx, my - ry], [mx + rx, my - ry], [mx + rx, my + ry], [mx - rx, my + ry]],
        BOB_COLORS.white,
        2.6 * u
      );
      p.stroke([[mx - rx, my], [mx + rx, my]], 1.8 * u, INK);
      break;
    }
    case "wave": {
      const pts: P2[] = [];
      for (let i = 0; i <= 12; i++) {
        pts.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.6 * u * Math.sin(i * 1.3)]);
      }
      p.stroke(pts, 3 * u);
      break;
    }
    case "sarcastic":
      p.stroke([[mx - 7 * u * k, my + 1 * u], [mx + 7 * u * k, my - 2.2 * u]], mw);
      break;
    case "neutral":
    default:
      p.stroke([[mx - 6 * u * k, my], [mx + 6 * u * k, my - 0.6 * u]], mw);
      break;
  }
}

function drawCastRigHair(
  p: Pen,
  pal: CastRigPalette,
  hp: P2[],
  H: Blob,
  cx: number,
  hc: number,
  light: number,
  ow: number,
  view: BobSkeletonPose["view"],
  facing: number,
  hairBounceDeg: number
): void {
  const hatRad = rad(hairBounceDeg);
  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const crown = hc - H.b;
  const s = facing >= 0 ? 1 : -1;

  if (view === "back") {
    let backHair = hp.map(([x, y]) => {
      const dx = x - cx;
      const dy = y - hc;
      const scale = dy < 0 ? 1.08 : 1.04;
      const maxY = pal.id === "jack" ? hc + H.b * 0.42 : hc + H.b * 0.86;
      const clampedY = Math.min(maxY, hc + dy * scale);
      return [cx + dx * scale, clampedY - 2 * u] as P2;
    });
    if (hatRad) backHair = rotPts(backHair, hatRad, cx, hc);
    p.shadedFill(backHair, pal.hair, mul(pal.hair, SH_FELT), light, H.a, 0.38);
    p.poly(backHair, null, ow * 0.92);

    if (pal.id === "jack") {
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const px = cx - H.a * 0.82 + t * H.a * 1.64;
        const py = crown + 4 * u + Math.abs(t - 0.5) * 14 * u;
        p.ell(px, py, 9 * u, 8 * u, pal.hair, ow * 0.5);
      }
    } else {
      const hi = rotPts(
        [[cx - 16 * u, crown + 10 * u], [cx + 2 * u, crown + 1 * u], [cx + 20 * u, crown + 11 * u]],
        hatRad,
        cx,
        hc
      );
      p.stroke(hi, 3.4 * u, pal.hairHighlight);
    }
    return;
  }

  if (pal.id === "jack") {
    // Crisp modern short tapered fade with textured dark curls/puffs on top
    const fadeTop = crown + 0.22 * HH;
    let baseCap: P2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const ang = Math.PI + t * Math.PI;
      baseCap.push([cx + Math.cos(ang) * H.a * 0.96, fadeTop - 2 * u + Math.sin(ang) * H.b * 0.45]);
    }
    const puffs: P2[] = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      puffs.push([cx - H.a * 0.86 + t * H.a * 1.72, crown + 4 * u + Math.abs(t - 0.5) * 14 * u]);
    }
    if (hatRad) baseCap = rotPts(baseCap, hatRad, cx, hc);
    p.shadedFill(baseCap, pal.hair, mul(pal.hair, SH_FELT), light, H.a, 0.3);
    p.poly(baseCap, null, ow * 0.85);
    const rotPuffs = hatRad ? rotPts(puffs, hatRad, cx, hc) : puffs;
    for (const [px, py] of rotPuffs) {
      p.ell(px, py, 9.5 * u, 8.5 * u, pal.hair, ow * 0.55);
    }
    const line = rotPts([[cx - H.a * 0.85, fadeTop - 1 * u], [cx + H.a * 0.85, fadeTop - 1 * u]], hatRad, cx, hc);
    p.stroke(line, 2.8 * u, INK);
    return;
  }

  if (pal.id === "cal") {
    // Tall wavy swept-back dark espresso undercut with dynamic crest
    const cut = crown + 0.29 * HH;
    const side = view === "side";
    let crest: P2[] = side
      ? [
          [cx - H.a * 0.96, cut + 16 * u],
          [cx - H.a * 1.02, crown + 8 * u],
          [cx - H.a * 0.48, crown - 17 * u],
          [cx + H.a * 0.14, crown - 22 * u],
          [cx + H.a * 0.82, crown - 10 * u],
          [cx + H.a * 0.98, cut + 2 * u],
          [cx + H.a * 0.35, cut - 4 * u],
          [cx - H.a * 0.22, cut + 10 * u],
        ]
      : [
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
    p.shadedFill(crest, pal.hair, mul(pal.hair, SH_FELT), light, H.a, 0.35);
    p.poly(crest, null, ow * 0.9);
    const wave = rotPts(
      [[cx - H.a * 0.42, crown - 4 * u], [cx + H.a * 0.06, crown - 12 * u], [cx + H.a * 0.52, crown - 3 * u]],
      hatRad,
      cx,
      hc
    );
    p.stroke(wave, 2.8 * u, pal.hairHighlight);
    return;
  }

  // Bob: Tousled side-swept chestnut hair
  const cut = crown + 0.34 * HH;
  const side = view === "side";
  const keep = (x: number, y: number) =>
    y < cut || (side && x < cx - 6 * u && y < hc + 0.5 * H.b);

  const n = hp.length;
  const startIdx = Math.max(
    0,
    hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
  );
  let arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
    .filter(([x, y]) => keep(x, y))
    .map(([x, y]) => [cx + (x - cx) * 1.07, hc + (y - hc) * 1.07 - 3 * u] as P2);

  if (arc.length >= 3) {
    const [x0, y0] = arc[arc.length - 1];
    const [x1, y1] = arc[0];
    if (side) {
      arc.push(
        [cx + 34 * u, cut + 4 * u],
        [cx + 14 * u, cut - 3 * u],
        [cx - 4 * u, cut + 12 * u],
        [x1 + 4 * u, y1 + 4 * u]
      );
    } else {
      arc.push(
        [x0 - 8 * u * s, y0 + 7 * u],
        [cx + s * 14 * u, cut + 6 * u],
        [cx - s * 4 * u, cut - 3 * u],
        [cx - s * 20 * u, cut + 5 * u],
        [x1 + 6 * u * s, y1 + 6 * u]
      );
    }
    if (hatRad) arc = rotPts(arc, hatRad, cx, hc);
    p.shadedFill(arc, pal.hair, mul(pal.hair, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow * 0.9);
    const hi = rotPts(
      [[cx - 12 * u, crown + 6 * u], [cx + 4 * u, crown - 2 * u], [cx + 18 * u, crown + 7 * u]],
      hatRad,
      cx,
      hc
    );
    p.stroke(hi, 3.2 * u, pal.hairHighlight);
  }
}

function drawReaction(
  p: Pen,
  reaction: BobReaction,
  phase: number,
  cx: number,
  hc: number,
  H: Blob,
  u: number,
  facing: number
): void {
  if (reaction === "none") return;
  const s = facing >= 0 ? 1 : -1;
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
}

/**
 * Permanent 4-view main-cast renderer driven by BobSkeletonPose for Bob, Jack, and Cal.
 * Preserves 100% locked mainCast.ts silhouettes, palettes, hair, outfits, and Bridge Pen craft.
 */
export function drawCastRig(p: Pen, castId: CastId, pose: BobSkeletonPose, light = rad(-120)): void {
  const P = BOB_PROPORTIONS;
  const pal = CAST_RIG_PALETTES[castId];
  const { view, facing, pelvisOffset, torsoLean, squash, breath, legL, legR, armL, armR, face } = pose;
  const side = view === "side";
  const back = view === "back";
  const threeQ = view === "threeQuarter";

  const sq = clamp(squash, -0.22, 0.22);
  const vScale = 1 - sq;
  const hScale = 1 + sq * 0.72 + breath * 0.015;

  const baseH = headBlob(pal.seed, pal.headA, side ? 1 : back ? 0 : facing);
  const H: Blob = {
    ...baseH,
    a: pal.headA * (1 + sq * 0.3),
    b: pal.headB * (1 - sq * 0.4),
    asym: side ? 0.11 : back ? 0 : baseH.asym,
    egg: pal.headEgg,
  };

  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const thick = thickAngle(light);
  const ow = 4.9 * u;

  const torsoBot = P.STAND_TORSO_BOT + pelvisOffset[1];
  const chin = torsoBot - P.TORSO_LEN * vScale * P.HEAD_H;
  const hc = chin - H.b + face.headNod;
  const hipY = torsoBot - 0.12 * P.HEAD_H * vScale;
  const tcx =
    P.CENTER_X +
    pelvisOffset[0] +
    (side ? 2 * u : threeQ ? 5 * u * (facing >= 0 ? 1 : -1) : 3 * u * facing);

  const legCol = mix(pal.pants, INK, 0.48);
  const farLegCol = mix(pal.pants, INK, 0.68);
  const armCol = mix(pal.top, INK, 0.42);
  const farArmCol = mix(pal.top, INK, 0.62);

  // ---- 1. Stick Legs (Exact 2-Bone IK) + Character Sneakers/Boots ----
  p.rot = null;
  const drawShoe = (foot: P2, footAngleDeg: number, sideSign: -1 | 1, isFar: boolean) => {
    const dir = side || threeQ ? 1 : back ? sideSign * 0.75 : sideSign;
    const [fx, fy] = foot;
    const shoeCol = isFar ? shade(pal.shoe, 0.82) : pal.shoe;
    const a = rad(footAngleDeg);
    if (back) {
      const pts = rotPts(
        [
          [fx - 7.5 * u, fy - 4.5 * u],
          [fx + 7.5 * u, fy - 4.5 * u],
          [fx + 8.5 * u, fy + 2 * u],
          [fx - 8.5 * u, fy + 2 * u],
        ],
        a,
        fx,
        fy
      );
      p.poly(pts, shoeCol, 2 * u);
      const solePts = rotPts([[fx - 8.5 * u, fy + 2 * u], [fx + 8.5 * u, fy + 2 * u]], a, fx, fy);
      p.stroke(solePts, 2.8 * u, pal.sole);
    } else {
      if (pal.id === "jack") {
        p.stroke([[fx, fy - 6 * u], [fx, fy]], pal.limbW * u, INK);
      }
      const pts = rotPts(
        [
          [fx - dir * 4 * u, fy - 4.2 * u],
          [fx + dir * 14 * u, fy - 3 * u],
          [fx + dir * 15 * u, fy + 2 * u],
          [fx - dir * 4 * u, fy + 2 * u],
        ],
        a,
        fx,
        fy
      );
      p.poly(pts, shoeCol, 2 * u);
      if (pal.id === "bob") {
        const solePts = rotPts([[fx - dir * 4 * u, fy + 2 * u], [fx + dir * 15 * u, fy + 2 * u]], a, fx, fy);
        p.stroke(solePts, 2.8 * u, pal.sole);
      } else if (pal.id === "jack") {
        const cuffPts = rotPts([[fx - dir * 3 * u, fy - 3.5 * u], [fx + dir * 5 * u, fy - 3.5 * u]], a, fx, fy);
        p.stroke(cuffPts, 2.2 * u, INK);
      }
    }
  };

  const legOrder: Array<{ s: -1 | 1; leg: BobSkeletonPose["legL"]; far: boolean }> =
    side || threeQ
      ? [
          { s: -1, leg: legL, far: true },
          { s: 1, leg: legR, far: false },
        ]
      : [
          { s: -1, leg: legL, far: false },
          { s: 1, leg: legR, far: false },
        ];

  const drawOneLeg = (item: (typeof legOrder)[number]) => {
    const hip = getHipRoot(view, item.s, pelvisOffset);
    const fs = item.leg.foreshorten ?? (item.leg.front && !side ? 0.54 : 1);
    const ik = solveTwoBoneIK(hip, item.leg.foot, P.THIGH_LEN * fs, P.SHIN_LEN * fs, item.leg.kneeBendDir);
    p.stroke(curve(hip, ik.mid, ik.end, 10), pal.limbW * u, item.far ? farLegCol : legCol);
    drawShoe(ik.end, item.leg.footAngleDeg, item.s, item.far);
  };

  for (const item of legOrder) {
    if (!item.leg.front) drawOneLeg(item);
  }

  // ---- 2. Upper Body Transform (Lean around Hip) ----
  const leanRad = rad(torsoLean);
  p.rot = torsoLean ? [leanRad, P.CENTER_X + pelvisOffset[0], hipY] : null;

  const T: Blob = {
    a:
      (side
        ? P.TORSO_A_SIDE * (0.72 + 0.28 * pal.torsoWFactor)
        : (threeQ ? P.TORSO_A_FRONT * 0.92 : P.TORSO_A_FRONT) * pal.torsoWFactor) * hScale,
    b: 0.5 * (torsoBot - (chin - 0.22 * P.HEAD_H)),
    nTop: 2.2,
    nBot: 2.6,
    egg: pal.torsoEgg,
    asym: side ? 0.08 : threeQ ? 0.05 : 0.03 * facing,
    rot: 0,
    noise: 0.005,
    seed: pal.seed + 7,
  };
  const tcy = torsoBot - T.b;
  const tp = blobPts(tcx, tcy, T);

  // Solve both arms via 2-bone analytic IK
  const armSpecs: Array<{ s: -1 | 1; arm: BobSkeletonPose["armL"]; far: boolean }> = [
    { s: -1, arm: armL, far: side || threeQ },
    { s: 1, arm: armR, far: false },
  ];

  const solvedArms = armSpecs.map((item) => {
    const rawSh = getShoulderRoot(view, item.s, pelvisOffset, facing);
    const sh: P2 = side ? rawSh : [tcx + item.s * 0.84 * T.a, rawSh[1]];
    const ik = solveTwoBoneIK(sh, item.arm.hand, P.UPPER_ARM_LEN, P.FOREARM_LEN, item.arm.bendDir);
    const dirAng =
      item.arm.handRotDeg !== undefined
        ? rad(item.arm.handRotDeg)
        : Math.atan2(ik.end[1] - ik.mid[1], ik.end[0] - ik.mid[0]);
    return { ...item, sh, ik, dirAng };
  });

  const drawSolvedArm = (a: (typeof solvedArms)[number]) => {
    p.stroke(curve(a.sh, a.ik.mid, a.ik.end, 10), (pal.limbW - 0.5) * u, a.far ? farArmCol : armCol);
    // Cal's signature wristwatch on left wrist
    if (pal.id === "cal" && a.s < 0) {
      const wx = a.ik.end[0] + (a.ik.mid[0] - a.ik.end[0]) * 0.16;
      const wy = a.ik.end[1] + (a.ik.mid[1] - a.ik.end[1]) * 0.16;
      p.dot(wx, wy, 4.2 * u, "#241726");
      p.dot(wx, wy, 2.2 * u, "#d4a84f");
    }
    drawHand(p, a.ik.end, a.dirAng, a.arm.handShape, u, a.s, pal.skin);
  };

  for (const a of solvedArms) {
    if (!a.arm.front || (back && !a.arm.front)) drawSolvedArm(a);
  }

  // ---- 3. Character Torso Outfit Details (View-Aware) ----
  p.gradFill(tp, pal.top, mul(pal.top, SH_CLOTH), light);
  p.clip(tp, () => {
    if (back) {
      p.stroke([[tcx, chin + 0.1 * P.HEAD_H], [tcx, torsoBot]], 1.8 * u, shade(pal.top, 0.72));
      p.stroke(
        [[tcx - T.a, torsoBot - 0.08 * P.HEAD_H], [tcx + T.a, torsoBot - 0.08 * P.HEAD_H]],
        pal.id === "jack" ? 6.5 * u : 2.2 * u,
        pal.id === "jack" ? "#28242E" : shade(pal.top, 0.72)
      );
    } else if (pal.id === "bob") {
      if (side) {
        const frontX = tcx + T.a * 0.78;
        p.poly(
          [
            [frontX - 10 * u, chin],
            [frontX + 12 * u, chin],
            [frontX + 12 * u, torsoBot + 0.04 * P.HEAD_H],
            [frontX - 6 * u, torsoBot + 0.04 * P.HEAD_H],
          ],
          pal.undershirt,
          1.8 * u
        );
        p.stroke([[frontX - 8 * u, chin + 0.36 * P.HEAD_H], [frontX + 10 * u, chin + 0.36 * P.HEAD_H]], 4 * u, BOB_COLORS.stripe);
        p.stroke([[frontX - 5 * u, chin + 0.05 * P.HEAD_H], [frontX - 2 * u, chin + 0.28 * P.HEAD_H]], 2 * u, pal.undershirt);
        p.stroke([[tcx + 4 * u, torsoBot - 0.22 * P.HEAD_H], [frontX - 6 * u, torsoBot - 0.26 * P.HEAD_H]], 1.8 * u, shade(pal.top, 0.7));
      } else {
        const vx = tcx + (threeQ ? 14 * u * (facing >= 0 ? 1 : -1) : 3 * u * facing);
        const teeW = threeQ ? 9.5 * u : 11 * u;
        p.poly(
          [
            [vx - teeW, chin - 0.05 * P.HEAD_H],
            [vx + teeW, chin - 0.05 * P.HEAD_H],
            [vx + teeW * 0.85, torsoBot + 0.04 * P.HEAD_H],
            [vx - teeW * 0.85, torsoBot + 0.04 * P.HEAD_H],
          ],
          pal.undershirt,
          1.8 * u
        );
        p.stroke([[vx - teeW, chin + 0.36 * P.HEAD_H], [vx + teeW, chin + 0.36 * P.HEAD_H]], 4 * u, BOB_COLORS.stripe);
        p.stroke([[vx - teeW * 0.65, chin + 0.05 * P.HEAD_H], [vx - teeW * 0.72, chin + 0.28 * P.HEAD_H]], 2 * u, pal.undershirt);
        p.stroke([[vx + teeW * 0.65, chin + 0.05 * P.HEAD_H], [vx + teeW * 0.72, chin + 0.28 * P.HEAD_H]], 2 * u, pal.undershirt);
        p.stroke([[tcx - 0.72 * T.a, torsoBot - 0.22 * P.HEAD_H], [vx - teeW, torsoBot - 0.26 * P.HEAD_H]], 1.8 * u, shade(pal.top, 0.7));
        p.stroke([[tcx + 0.72 * T.a, torsoBot - 0.22 * P.HEAD_H], [vx + teeW, torsoBot - 0.26 * P.HEAD_H]], 1.8 * u, shade(pal.top, 0.7));
      }
    } else if (pal.id === "jack") {
      // Mustard bomber jacket with charcoal collar/hem, center zip, chest pocket flap
      const vx = side ? tcx + T.a * 0.72 : tcx + (threeQ ? 10 * u * (facing >= 0 ? 1 : -1) : 3 * u * facing);
      p.poly(
        [
          [vx - 8 * u, chin - 0.06 * P.HEAD_H],
          [vx + 8 * u, chin - 0.06 * P.HEAD_H],
          [vx + 6 * u, chin + 0.24 * P.HEAD_H],
          [vx - 6 * u, chin + 0.24 * P.HEAD_H],
        ],
        pal.undershirt,
        1.6 * u
      );
      p.stroke([[vx, chin + 0.22 * P.HEAD_H], [vx, torsoBot + 0.02 * P.HEAD_H]], 2.2 * u, "#28242E");
      p.stroke([[tcx - T.a, torsoBot - 0.06 * P.HEAD_H], [tcx + T.a, torsoBot - 0.06 * P.HEAD_H]], 6.5 * u, "#28242E");
      if (!side) {
        p.poly(
          [
            [vx + 9 * u, chin + 0.3 * P.HEAD_H],
            [vx + 20 * u, chin + 0.3 * P.HEAD_H],
            [vx + 20 * u, chin + 0.44 * P.HEAD_H],
            [vx + 9 * u, chin + 0.44 * P.HEAD_H],
          ],
          shade(pal.top, 0.86),
          1.5 * u
        );
      }
    } else {
      // Cal: Forest-olive utility overshirt with collar lapels, button placket, and pocket
      const vx = side ? tcx + T.a * 0.72 : tcx + (threeQ ? 11 * u * (facing >= 0 ? 1 : -1) : 3 * u * facing);
      p.poly(
        [
          [vx - 9 * u, chin - 0.05 * P.HEAD_H],
          [vx + 9 * u, chin - 0.05 * P.HEAD_H],
          [vx + 5 * u, chin + 0.28 * P.HEAD_H],
          [vx - 5 * u, chin + 0.28 * P.HEAD_H],
        ],
        pal.undershirt,
        1.6 * u
      );
      p.stroke([[vx, chin + 0.26 * P.HEAD_H], [vx, torsoBot + 0.02 * P.HEAD_H]], 2 * u, shade(pal.top, 0.72));
      for (let b = 0; b < 3; b++) {
        p.dot(vx, chin + (0.36 + b * 0.19) * P.HEAD_H, 2.1 * u, "#f1f5f9");
      }
      if (!side) {
        p.poly(
          [
            [vx + 9 * u, chin + 0.32 * P.HEAD_H],
            [vx + 22 * u, chin + 0.32 * P.HEAD_H],
            [vx + 22 * u, chin + 0.48 * P.HEAD_H],
            [vx + 9 * u, chin + 0.48 * P.HEAD_H],
          ],
          shade(pal.top, 0.88),
          1.5 * u
        );
      }
    }
  });
  p.inkRing(tp, ow, thick);

  // Draped hood only for Bob
  if (pal.id === "bob") {
    if (back) {
      const hShift = facing * 12 * u;
      const hoodPts: P2[] = [
        [tcx + hShift - 0.68 * T.a, chin + 0.02 * P.HEAD_H],
        [tcx + hShift - 0.52 * T.a, chin + 0.36 * P.HEAD_H],
        [tcx + hShift, chin + 0.44 * P.HEAD_H],
        [tcx + hShift + 0.52 * T.a, chin + 0.36 * P.HEAD_H],
        [tcx + hShift + 0.68 * T.a, chin + 0.02 * P.HEAD_H],
        [tcx + hShift + 0.32 * T.a, chin - 0.04 * P.HEAD_H],
        [tcx + hShift - 0.32 * T.a, chin - 0.04 * P.HEAD_H],
      ];
      p.shadedFill(hoodPts, shade(pal.top, 1.06), mul(pal.top, SH_CLOTH), light, T.a, 0.32);
      p.poly(hoodPts, null, ow * 0.82);
      p.stroke(
        [
          [tcx + hShift - 0.36 * T.a, chin + 0.16 * P.HEAD_H],
          [tcx + hShift, chin + 0.26 * P.HEAD_H],
          [tcx + hShift + 0.36 * T.a, chin + 0.16 * P.HEAD_H],
        ],
        2.2 * u,
        pal.topInside
      );
    } else if (side) {
      const hoodSide: P2[] = [
        [tcx - 0.3 * T.a, chin + 0.02 * P.HEAD_H],
        [tcx - 0.92 * T.a, chin + 0.12 * P.HEAD_H],
        [tcx - 0.85 * T.a, chin + 0.34 * P.HEAD_H],
        [tcx - 0.28 * T.a, chin + 0.24 * P.HEAD_H],
      ];
      p.shadedFill(hoodSide, shade(pal.top, 0.96), mul(pal.top, SH_CLOTH), light, T.a, 0.3);
      p.poly(hoodSide, null, ow * 0.75);
    }
  }

  // Front-layered legs
  const prevRot = p.rot;
  p.rot = null;
  for (const item of legOrder) {
    if (item.leg.front) drawOneLeg(item);
  }
  p.rot = prevRot;

  // Front-layered arms below head
  const headOverY = chin + 12 * u;
  for (const a of solvedArms) {
    if (a.arm.front && a.ik.end[1] >= headOverY) drawSolvedArm(a);
  }

  // ---- 4. Head, Hair & Parametric Facial Expression ----
  const headX = P.CENTER_X + pelvisOffset[0];
  const Ah = torsoLean + face.headTilt;
  const [cpx, cpy] = rotAbout([headX, chin], leanRad, [headX, hipY]);
  p.rot = Ah ? [rad(Ah), headX, chin, cpx - headX, cpy - chin] : null;

  const hp = blobPts(headX, hc, H);
  p.shadedFill(hp, pal.skin, mul(pal.skin, pal.skinShade), light, H.a);
  p.inkRing(hp, ow, thick);

  if (back) {
    drawCastRigHair(p, pal, hp, H, headX, hc, light, ow, "back", 0, face.hairBounce);
    drawReaction(p, face.reaction, face.reactionPhase, headX, hc, H, u, 1);
    p.rot = prevRot;
    for (const a of solvedArms) {
      if (a.arm.front && a.ik.end[1] < headOverY) drawSolvedArm(a);
    }
    p.rot = null;
    return;
  }

  drawCastRigHair(p, pal, hp, H, headX, hc, light, ow, view, facing, face.hairBounce);

  if (side) {
    const ex = headX + 27 * u;
    const ey = hc;
    if (pal.hasBlushDefault && face.blush > 0.05) {
      p.ell(headX + 16 * u, ey + 13 * u, 7 * u, 4 * u, BOB_COLORS.blush, 0);
    }
    drawParametricEye(p, ex, ey, face.eyeOpenR, face.eyeWide, face.pupilScale, 0.55 + face.lookX * 0.3, face.lookY, face.blink, u, 1, face.cheekLift, pal.skin, pal.eyeScale);
    const by = ey - 19 * u + face.browRHeight * u;
    const ba = rad(face.browRAngle);
    const bPts = rotPts([[ex - 7 * u, by], [ex + 8 * u, by]], ba, ex, by);
    taper(p, bPts[1], bPts[0], 4.8 * u * pal.browThickFactor, 2.5 * u * pal.browThickFactor);
    if (pal.id === "bob") {
      p.arc(headX + 46 * u, hc + 8 * u, 5.5 * u, 4.2 * u, 280, 95, 2.6 * u, INK);
    } else {
      p.stroke([[headX + 44 * u, hc + 4 * u], [headX + 47.5 * u, hc + 9 * u], [headX + 43 * u, hc + 10 * u]], 2.8 * u);
    }
    drawParametricMouth(p, face, headX + 33 * u, hc + 21 * u, u, 0.65);
    if (pal.hasStubble) {
      for (const [ox, oy] of [[24, 30], [31, 32], [28, 35]] as const) {
        p.dot(headX + ox * u, hc + oy * u, 1.3 * u, BOB_COLORS.stubble);
      }
    }
  } else {
    const fShift = threeQ ? 17 * u * (facing >= 0 ? 1 : -1) : 7 * u * facing;
    const fx = headX + fShift;
    const exSpan = (threeQ ? 12.2 : 14.5) * pal.eyeSpanFactor * u;
    const ey = hc + (pal.id === "cal" ? -2 * u : 0) - face.cheekLift * 1.4 * u;

    if ((pal.hasBlushDefault && face.blush > 0.05) || face.blush > 0.7) {
      const rx = (6.8 + 2.2 * face.blush) * u;
      const ry = (3.8 + 1.4 * face.blush) * u;
      p.ell(fx - (threeQ ? 18 : 22) * u, ey + (13 - 2.5 * face.cheekLift) * u, rx, ry, BOB_COLORS.blush, 0);
      p.ell(fx + (threeQ ? 18 : 22) * u, ey + (13 - 2.5 * face.cheekLift) * u, rx, ry, BOB_COLORS.blush, 0);
    }

    for (const s of [-1, 1] as const) {
      const x = fx + s * exSpan;
      const openVal = s < 0 ? face.eyeOpenL : face.eyeOpenR;
      drawParametricEye(p, x, ey, openVal, face.eyeWide, face.pupilScale, face.lookX, face.lookY, face.blink, u, s, face.cheekLift, pal.skin, pal.eyeScale);

      if (face.tears > 0.1) {
        p.stroke([[x, ey + 6 * u], [x + s * 2 * u, ey + (14 + 10 * face.tears) * u]], 3.2 * u, BOB_COLORS.tear);
      }

      const bH = s < 0 ? face.browLHeight : face.browRHeight;
      const bAng = s < 0 ? face.browLAngle : -face.browRAngle;
      const by = ey - (pal.id === "cal" ? 17.5 : 19.5) * u + bH * u;
      if (face.eyeWide > 0.45 && face.blink < 0.3) {
        p.arc(x, by - 4 * u, 9 * u, 3.2 * u, 200, 340, 4 * u);
      } else {
        const bPts = rotPts([[x - s * 8.5 * u, by], [x + s * 8.5 * u, by]], rad(bAng), x, by);
        taper(p, bPts[0], bPts[1], 4.8 * u * pal.browThickFactor, 2.5 * u * pal.browThickFactor);
      }
    }

    const nx = fx + 2 * u * (threeQ ? (facing >= 0 ? 1 : -1) : facing);
    if (pal.id === "bob") {
      p.arc(nx, hc + 8 * u, 4.5 * u, 3.2 * u, 200, 20, 2.5 * u, INK);
    } else if (pal.id === "cal") {
      p.stroke([[nx - 1.5 * u, hc + 4 * u], [nx + 2.5 * u, hc + 10 * u], [nx - 1 * u, hc + 11 * u]], 2.4 * u, INK);
    } else {
      p.arc(nx, hc + 8 * u, 3.2 * u, 2.4 * u, 200, 20, 2.2 * u, INK);
    }

    const mx = fx + 1 * u * facing;
    const my = hc + 21 * u;
    drawParametricMouth(p, face, mx, my, u, threeQ ? 0.92 : 1.06);

    if (pal.hasStubble) {
      for (const [ox, oy] of [[-8, 30], [0, 32], [8, 30], [-4, 34], [5, 34]] as const) {
        p.dot(mx + ox * u, hc + oy * u, 1.3 * u, BOB_COLORS.stubble);
      }
    }
  }

  const headRot = p.rot;
  p.rot = prevRot;
  for (const a of solvedArms) {
    if (a.arm.front && a.ik.end[1] < headOverY) drawSolvedArm(a);
  }

  p.rot = headRot;
  drawReaction(p, face.reaction, face.reactionPhase, headX, hc, H, u, facing);
  p.rot = null;
}

/**
 * Permanent 4-view Bob renderer driven by BobSkeletonPose.
 * Backwards-compatible wrapper over drawCastRig(p, "bob", pose, light).
 */
export function drawBobRig(p: Pen, pose: BobSkeletonPose, light = rad(-120)): void {
  drawCastRig(p, "bob", pose, light);
}
