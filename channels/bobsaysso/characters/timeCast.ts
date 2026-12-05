// Reusable 2D Cast for Bob Says So Episode 006 ("A Scientist Discovered a Way to Pause Time").
// Built in the 600 x 1000 design space (soles at y = 975 -> 1.72 m tall at Actor scale = 1.0)
// using bridge/toon.ts Pen + #241726 plum ink.
import { Pen, INK, SKIN, mul } from "../../../apps/renderer/src/videos/bridge/toon";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.66, 0.68, 0.78];
const rad = (d: number) => (d * Math.PI) / 180;

export type ScientistPose =
  | "press_button"
  | "amazed"
  | "explore_touch"
  | "notice_timer"
  | "panic_controls"
  | "inspect_wiring"
  | "despair_alone";

export type ScientistMood = "curious" | "delighted" | "shocked" | "panicked" | "despair";
export type Viseme = "closed" | "mid" | "open" | "o";

const rrectPts = (x0: number, y0: number, x1: number, y1: number, r: number, n = 5): P2[] => {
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

const superHeadPts = (cx: number, cy: number, rx: number, ry: number): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const p = sa < 0 ? 1.85 : 2.25;
    const taper = sa > 0 ? 1 - 0.1 * sa : 1;
    pts.push([
      cx + Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx * taper,
      cy + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * ry,
    ]);
  }
  return pts;
};

const drawEye = (p: Pen, ex: number, ey: number, rx: number, ry: number, blink: number, wide = false, lookY = 0) => {
  if (blink > 0.5) {
    p.stroke([[ex - rx, ey], [ex + rx, ey]], 6, INK);
    return;
  }
  const r = wide ? ry * 1.22 : ry;
  p.ell(ex, ey, rx, r, WHITE, 6);
  p.dot(ex + 3, ey + lookY, wide ? 6.5 : 8, INK);
  if (!wide) {
    p.poly(
      [
        [ex - rx, ey - r],
        [ex + rx, ey - r],
        [ex + rx, ey - r * 0.25],
        [ex - rx, ey - r * 0.25],
      ],
      mul(SKIN, SH_SKIN),
      0
    );
    p.stroke([[ex - rx, ey - r * 0.25], [ex + rx, ey - r * 0.25]], 5, INK);
  }
};

const drawMouth = (p: Pen, mx: number, my: number, mouth: Viseme, mood: ScientistMood) => {
  if (mouth === "open") {
    p.ell(mx, my + 8, 19, 15, MOUTH_DARK, 6);
    p.ell(mx, my + 17, 11, 6, TONGUE, 0);
  } else if (mouth === "o") {
    p.ell(mx, my + 8, 12, 14, MOUTH_DARK, 6);
  } else if (mouth === "mid") {
    p.ell(mx, my + 6, 16, 8, MOUTH_DARK, 5);
  } else if (mood === "delighted") {
    p.stroke([[mx - 20, my], [mx, my + 14], [mx + 22, my - 2]], 6, INK);
  } else if (mood === "panicked" || mood === "shocked") {
    p.ell(mx, my + 7, 15, 11, MOUTH_DARK, 6);
  } else if (mood === "despair") {
    p.stroke([[mx - 18, my + 10], [mx, my + 2], [mx + 18, my + 10]], 6, INK);
  } else {
    p.stroke([[mx - 16, my + 4], [mx + 16, my + 2]], 6, INK);
  }
};

export interface ScientistOpts {
  pose?: ScientistPose;
  mood?: ScientistMood;
  mouth?: Viseme;
  breath?: number;
  blink?: number;
  sweat?: boolean;
  backView?: boolean;
  walkPhase?: number;
}

/**
 * Scientist in crisp white knee-length lab coat over dark slate turtleneck,
 * charcoal trousers, ID badge lanyard, and rectangular glasses. Soles at y = 975.
 */
export function drawScientist(p: Pen, opts: ScientistOpts = {}): void {
  const {
    pose = "amazed",
    mood = "curious",
    mouth = "closed",
    breath = 0,
    blink = 0,
    sweat = false,
    backView = false,
    walkPhase = 0,
  } = opts;

  const cx = 300;
  const by = breath * 5;
  const coat = "#f8fafc";
  const coatSh = "#cbd5e1";
  const shirt = "#334155";
  const pants = "#1e293b";
  const pantsSh = "#0f172a";
  const hair = "#3b2314";
  const skin = SKIN;

  p.ol = 10;

  // Legs & dark shoes (soles at y = 975)
  const stride = Math.sin(walkPhase) * 26;
  p.line([[cx - 26 - stride * 0.4, 755 + by], [cx - 32 - stride, 945]], pants, 42);
  p.line([[cx + 26 + stride * 0.4, 755 + by], [cx + 32 + stride, 945]], pantsSh, 42);
  p.poly(rrectPts(cx - 60 - stride, 938, cx - 4 - stride, 975, 10), "#0f172a", 9);
  p.poly(rrectPts(cx + 4 + stride, 938, cx + 62 + stride, 975, 10), "#020617", 9);

  // Back arm
  if (pose === "panic_controls") {
    p.line([[cx - 58, 565 + by], [cx - 115, 515 + by], [cx - 95, 455 + by]], coatSh, 32);
    p.dot(cx - 95, 455 + by, 17, skin);
  } else if (pose === "amazed") {
    p.line([[cx - 58, 570 + by], [cx - 110, 620 + by], [cx - 135, 570 + by]], coatSh, 32);
    p.dot(cx - 135, 570 + by, 17, skin);
  } else {
    p.line([[cx - 56, 570 + by], [cx - 78, 675 + by], [cx - 58, 745 + by]], coatSh, 32);
    p.dot(cx - 58, 745 + by, 17, skin);
  }

  // Lab Coat Torso (knee-length y = 540..830)
  p.poly(rrectPts(cx - 70, 542 + by, cx + 70, 828 + by, 22), coat, 10);
  if (!backView) {
    // Dark slate turtleneck V-opening + ID badge lanyard
    p.poly(
      [
        [cx - 26, 542 + by],
        [cx + 26, 542 + by],
        [cx + 6, 650 + by],
        [cx - 6, 650 + by],
      ],
      shirt,
      7
    );
    p.stroke([[cx - 12, 542 + by], [cx, 668 + by], [cx + 12, 542 + by]], 5, "#ef4444");
    p.poly(rrectPts(cx - 14, 668 + by, cx + 14, 704 + by, 4), "#e0f2fe", 5);
    // Coat lapels & vertical seam
    p.stroke([[cx, 650 + by], [cx, 825 + by]], 5, "#94a3b8");
  }

  // Neck
  p.line([[cx, 492 + by], [cx, 552 + by]], skin, 32);

  // Head
  const leanX = pose === "inspect_wiring" ? 16 : pose === "notice_timer" ? 10 : 0;
  const leanY = pose === "inspect_wiring" ? 18 : pose === "despair_alone" ? 14 : 0;
  const hx = cx + leanX;
  const hy = 425 + by * 0.9 + leanY;
  p.poly(superHeadPts(hx, hy, 76, 84), skin, 10);

  if (backView) {
    p.ell(hx, hy - 14, 76, 74, hair, 10);
  } else {
    // Messy scientist hair
    p.poly(
      [
        [hx - 74, hy - 28],
        [hx - 62, hy - 86],
        [hx - 20, hy - 104],
        [hx + 22, hy - 98],
        [hx + 66, hy - 80],
        [hx + 74, hy - 26],
        [hx + 45, hy - 54],
        [hx + 8, hy - 44],
        [hx - 35, hy - 58],
      ],
      hair,
      9
    );

    // Eyes + Rectangular Glasses
    const wide = mood === "shocked" || mood === "panicked";
    drawEye(p, hx - 22, hy - 6, 17, 17, blink, wide, mood === "despair" ? 5 : 0);
    drawEye(p, hx + 24, hy - 6, 17, 17, blink, wide, mood === "despair" ? 5 : 0);

    // Glasses frames
    p.poly(rrectPts(hx - 44, hy - 26, hx - 2, hy + 14, 6), "rgba(255,255,255,0.12)", 5);
    p.poly(rrectPts(hx + 4, hy - 26, hx + 46, hy + 14, 6), "rgba(255,255,255,0.12)", 5);
    p.stroke([[hx - 2, hy - 8], [hx + 4, hy - 8]], 5, INK);

    // Expressive Brows
    const browY = hy - 34;
    if (mood === "panicked" || mood === "shocked") {
      p.stroke([[hx - 40, browY - 4], [hx - 8, browY - 12]], 6, INK);
      p.stroke([[hx + 8, browY - 12], [hx + 40, browY - 4]], 6, INK);
    } else if (mood === "despair") {
      p.stroke([[hx - 40, browY + 2], [hx - 8, browY - 6]], 6, INK);
      p.stroke([[hx + 8, browY - 6], [hx + 40, browY + 2]], 6, INK);
    } else {
      p.stroke([[hx - 38, browY], [hx - 8, browY - 2]], 6, INK);
      p.stroke([[hx + 8, browY - 2], [hx + 38, browY]], 6, INK);
    }

    // Nose & Mouth
    p.stroke([[hx + 2, hy + 6], [hx + 8, hy + 20], [hx, hy + 24]], 5, INK);
    drawMouth(p, hx + 2, hy + 44, mouth, mood);

    if (sweat) {
      p.poly(
        [
          [hx - 62, hy - 36],
          [hx - 54, hy - 16],
          [hx - 62, hy - 8],
          [hx - 70, hy - 16],
        ],
        "#38bdf8",
        4
      );
    }
  }

  // Front arm (pose-driven)
  if (pose === "press_button") {
    p.line([[cx + 58, 570 + by], [cx + 125, 600 + by], [cx + 168, 632 + by]], coat, 32);
    p.dot(cx + 168, 632 + by, 17, skin);
  } else if (pose === "explore_touch") {
    p.line([[cx + 58, 570 + by], [cx + 120, 520 + by], [cx + 165, 480 + by]], coat, 32);
    p.dot(cx + 165, 480 + by, 17, skin);
  } else if (pose === "panic_controls") {
    p.line([[cx + 58, 570 + by], [cx + 128, 540 + by], [cx + 150, 485 + by]], coat, 32);
    p.dot(cx + 150, 485 + by, 17, skin);
  } else if (pose === "inspect_wiring") {
    p.line([[cx + 56, 580 + by], [cx + 115, 650 + by], [cx + 148, 705 + by]], coat, 32);
    p.dot(cx + 148, 705 + by, 17, skin);
  } else if (pose === "amazed") {
    p.line([[cx + 58, 570 + by], [cx + 112, 610 + by], [cx + 135, 560 + by]], coat, 32);
    p.dot(cx + 135, 560 + by, 17, skin);
  } else {
    p.line([[cx + 56, 572 + by], [cx + 76, 680 + by], [cx + 56, 745 + by]], coat, 32);
    p.dot(cx + 56, 745 + by, 17, skin);
  }
}

/**
 * Frozen Commuter: Mid-stride pedestrian in trench coat holding a tilted open umbrella (motionless).
 */
export function drawFrozenCommuter(p: Pen): void {
  const cx = 300;
  const coat = "#d97706";
  const coatSh = mul(coat, SH_CLOTH);
  p.ol = 10;

  // Frozen mid-stride legs
  p.line([[cx - 22, 740], [cx - 65, 945]], "#1e293b", 40);
  p.line([[cx + 22, 740], [cx + 68, 932]], "#0f172a", 40);
  p.poly(rrectPts(cx - 92, 938, cx - 38, 975, 10), "#0f172a", 9);
  p.poly(rrectPts(cx + 42, 922, cx + 96, 960, 10), "#020617", 9);

  // Trench coat torso
  p.poly(rrectPts(cx - 65, 540, cx + 65, 800, 22), coat, 10);
  p.line([[cx - 56, 575], [cx - 90, 685], [cx - 72, 735]], coatSh, 30);
  p.dot(cx - 72, 735, 16, SKIN);

  // Head
  p.line([[cx, 495], [cx, 550]], SKIN, 30);
  p.poly(superHeadPts(cx, 430, 72, 80), SKIN, 10);
  p.ell(cx, 382, 68, 32, "#1e293b", 9);
  drawEye(p, cx - 22, 424, 15, 15, 0, false);
  drawEye(p, cx + 22, 424, 15, 15, 0, false);
  p.stroke([[cx - 14, 464], [cx + 14, 464]], 5, INK);

  // Arm holding tilted umbrella
  p.line([[cx + 55, 570], [cx + 108, 520], [cx + 125, 455]], coat, 30);
  p.dot(cx + 125, 455, 16, SKIN);
  p.stroke([[cx + 125, 465], [cx + 125, 220]], 8, "#1e293b");
  // Umbrella canopy
  p.poly(
    [
      [cx - 25, 235],
      [cx + 45, 185],
      [cx + 125, 172],
      [cx + 205, 185],
      [cx + 275, 235],
    ],
    "#0284c7",
    9
  );
}

/**
 * Frozen Cafe Patron: Seated/leaning customer frozen mid-reach toward coffee cup.
 */
export function drawFrozenCafePatron(p: Pen): void {
  const cx = 300;
  p.ol = 10;

  // Seated legs
  p.line([[cx - 24, 760], [cx - 28, 945]], "#334155", 40);
  p.line([[cx + 24, 760], [cx + 30, 945]], "#1e293b", 40);
  p.poly(rrectPts(cx - 56, 938, cx - 2, 975, 10), "#1e293b", 9);
  p.poly(rrectPts(cx + 4, 938, cx + 58, 975, 10), "#0f172a", 9);

  // Sweater torso
  p.poly(rrectPts(cx - 64, 548, cx + 64, 775, 24), "#7c3aed", 10);
  p.line([[cx, 495], [cx, 555]], SKIN, 30);
  p.poly(superHeadPts(cx, 430, 74, 82), SKIN, 10);
  p.ell(cx, 376, 72, 34, "#451a03", 9);
  drawEye(p, cx - 22, 424, 15, 15, 0, false);
  drawEye(p, cx + 22, 424, 15, 15, 0, false);
  p.stroke([[cx - 12, 464], [cx + 14, 460]], 5, INK);

  // Frozen mid-reach arm
  p.line([[cx - 56, 575], [cx - 120, 625], [cx - 165, 650]], "#6d28d9", 30);
  p.dot(cx - 165, 650, 16, SKIN);
}

/**
 * Frozen Courier: Mid-step courier with a tipping parcel frozen in mid-drop.
 */
export function drawFrozenCourier(p: Pen): void {
  const cx = 300;
  p.ol = 10;

  p.line([[cx - 24, 750], [cx - 54, 945]], "#334155", 40);
  p.line([[cx + 24, 750], [cx + 56, 935]], "#1e293b", 40);
  p.poly(rrectPts(cx - 80, 938, cx - 28, 975, 10), "#0f172a", 9);
  p.poly(rrectPts(cx + 30, 926, cx + 82, 964, 10), "#020617", 9);

  p.poly(rrectPts(cx - 64, 545, cx + 64, 770, 22), "#059669", 10);
  p.line([[cx, 495], [cx, 555]], SKIN, 30);
  p.poly(superHeadPts(cx, 430, 72, 80), SKIN, 10);
  // Cap
  p.poly([[cx - 72, 395], [cx + 72, 395], [cx + 54, 345], [cx - 54, 345]], "#065f46", 9);
  p.stroke([[cx - 74, 395], [cx - 110, 402]], 9, "#064e3b");
  drawEye(p, cx - 22, 425, 15, 15, 0, true);
  drawEye(p, cx + 22, 425, 15, 15, 0, true);
  p.ell(cx, 466, 12, 10, MOUTH_DARK, 5);

  // Arms reaching for a frozen mid-air parcel
  p.line([[cx - 54, 578], [cx - 108, 610]], "#047857", 28);
  p.dot(cx - 108, 610, 15, SKIN);
  p.poly(rrectPts(cx - 190, 560, cx - 120, 625, 6), "#d97706", 7);
}
