// Reusable 2D Cast for Bob Says So Episode 007 ("A Man Discovered a Secret 25th Hour").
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

export type GuardPose =
  | "stand_patrol"
  | "look_clock"
  | "hold_flashlight"
  | "reach_raindrop"
  | "open_door"
  | "look_desk"
  | "face_watcher";

export type GuardMood = "tired" | "skeptic" | "shocked" | "curious" | "tense";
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

const drawEye = (
  p: Pen,
  ex: number,
  ey: number,
  rx: number,
  ry: number,
  blink: number,
  wide = false,
  tired = false,
  lookX = 3,
  lookY = 0
) => {
  if (blink > 0.5) {
    p.stroke([[ex - rx, ey], [ex + rx, ey]], 6, INK);
    return;
  }
  const r = wide ? ry * 1.24 : ry;
  p.ell(ex, ey, rx, r, WHITE, 6);
  p.dot(ex + lookX, ey + lookY, wide ? 6.5 : 8, INK);
  if (!wide) {
    const lidFrac = tired ? 0.42 : 0.25;
    p.poly(
      [
        [ex - rx, ey - r],
        [ex + rx, ey - r],
        [ex + rx, ey - r * (1 - lidFrac * 2)],
        [ex - rx, ey - r * (1 - lidFrac * 2)],
      ],
      mul(SKIN, SH_SKIN),
      0
    );
    p.stroke(
      [[ex - rx, ey - r * (1 - lidFrac * 2)], [ex + rx, ey - r * (1 - lidFrac * 2)]],
      5,
      INK
    );
  }
  if (tired && !wide) {
    // Subtle tired under-eye crease
    p.stroke([[ex - rx * 0.75, ey + r + 5], [ex + rx * 0.75, ey + r + 5]], 3.5, "#9a7468");
  }
};

const drawMouth = (p: Pen, mx: number, my: number, mouth: Viseme, mood: GuardMood) => {
  if (mouth === "open") {
    p.ell(mx, my + 8, 19, 15, MOUTH_DARK, 6);
    p.ell(mx, my + 17, 11, 6, TONGUE, 0);
  } else if (mouth === "o") {
    p.ell(mx, my + 8, 12, 14, MOUTH_DARK, 6);
  } else if (mouth === "mid") {
    p.ell(mx, my + 6, 16, 8, MOUTH_DARK, 5);
  } else if (mood === "shocked") {
    p.ell(mx, my + 8, 14, 12, MOUTH_DARK, 6);
  } else if (mood === "skeptic") {
    p.stroke([[mx - 18, my + 6], [mx + 16, my + 1]], 6, INK);
  } else if (mood === "tense") {
    p.stroke([[mx - 16, my + 8], [mx, my + 4], [mx + 16, my + 8]], 6, INK);
  } else {
    p.stroke([[mx - 15, my + 5], [mx + 15, my + 4]], 6, INK);
  }
};

export interface NightGuardOpts {
  pose?: GuardPose;
  mood?: GuardMood;
  mouth?: Viseme;
  breath?: number;
  blink?: number;
  sweat?: boolean;
  backView?: boolean;
  walkPhase?: number;
  flashlightOn?: boolean;
}

/**
 * Tired night-shift security guard in navy uniform shirt, dark trousers,
 * gold badge, utility belt, peaked security cap, and handheld flashlight.
 * Soles at y = 975.
 */
export function drawNightGuard(p: Pen, opts: NightGuardOpts = {}): void {
  const {
    pose = "stand_patrol",
    mood = "tired",
    mouth = "closed",
    breath = 0,
    blink = 0,
    sweat = false,
    backView = false,
    walkPhase = 0,
    flashlightOn = true,
  } = opts;

  const cx = 300;
  const by = breath * 5;
  const shirt = "#1e3a5f";
  const shirtSh = "#152944";
  const pants = "#0f172a";
  const pantsSh = "#020617";
  const capCol = "#172554";
  const hair = "#3b281c";
  const skin = SKIN;

  p.ol = 10;

  // Legs & heavy work shoes (soles at y = 975)
  const stride = Math.sin(walkPhase) * 26;
  p.line([[cx - 26 - stride * 0.4, 750 + by], [cx - 32 - stride, 945]], pants, 42);
  p.line([[cx + 26 + stride * 0.4, 750 + by], [cx + 32 + stride, 945]], pantsSh, 42);
  p.poly(rrectPts(cx - 60 - stride, 938, cx - 4 - stride, 975, 10), "#0f172a", 9);
  p.poly(rrectPts(cx + 4 + stride, 938, cx + 62 + stride, 975, 10), "#020617", 9);

  // Back arm
  if (pose === "look_clock") {
    p.line([[cx - 58, 568 + by], [cx - 88, 650 + by], [cx - 70, 725 + by]], shirtSh, 32);
    p.dot(cx - 70, 725 + by, 17, skin);
  } else {
    p.line([[cx - 56, 570 + by], [cx - 76, 675 + by], [cx - 56, 745 + by]], shirtSh, 32);
    p.dot(cx - 56, 745 + by, 17, skin);
  }

  // Uniform Torso
  p.poly(rrectPts(cx - 68, 542 + by, cx + 68, 770 + by, 22), shirt, 10);
  // Utility belt
  p.poly(rrectPts(cx - 70, 732 + by, cx + 70, 766 + by, 8), "#0f172a", 8);
  p.poly(rrectPts(cx - 14, 734 + by, cx + 14, 764 + by, 4), "#cbd5e1", 5);

  if (!backView) {
    // Collar + tie/undershirt + gold security badge
    p.poly(
      [
        [cx - 26, 542 + by],
        [cx + 26, 542 + by],
        [cx + 8, 610 + by],
        [cx - 8, 610 + by],
      ],
      "#e2e8f0",
      6
    );
    p.poly(
      [
        [cx - 7, 560 + by],
        [cx + 7, 560 + by],
        [cx + 10, 685 + by],
        [cx, 705 + by],
        [cx - 10, 685 + by],
      ],
      "#0f172a",
      5
    );
    // Gold star/shield badge on chest
    p.poly(
      [
        [cx - 46, 585 + by],
        [cx - 22, 585 + by],
        [cx - 20, 616 + by],
        [cx - 34, 628 + by],
        [cx - 48, 616 + by],
      ],
      "#facc15",
      5
    );
    // Epaulets
    p.poly(rrectPts(cx - 66, 540 + by, cx - 34, 556 + by, 4), "#0f172a", 5);
    p.poly(rrectPts(cx + 34, 540 + by, cx + 66, 556 + by, 4), "#0f172a", 5);
  }

  // Neck
  p.line([[cx, 492 + by], [cx, 550 + by]], skin, 32);

  // Head
  const leanX = pose === "look_desk" ? 14 : pose === "reach_raindrop" ? 10 : 0;
  const leanY = pose === "look_desk" ? 14 : pose === "look_clock" ? -10 : 0;
  const hx = cx + leanX;
  const hy = 424 + by * 0.9 + leanY;
  p.poly(superHeadPts(hx, hy, 76, 84), skin, 10);

  if (backView) {
    p.ell(hx, hy - 14, 76, 74, hair, 10);
    // Back of security cap
    p.poly(rrectPts(hx - 76, hy - 96, hx + 76, hy - 40, 22), capCol, 9);
  } else {
    // Short tired hair under cap
    p.poly(
      [
        [hx - 74, hy - 28],
        [hx - 64, hy - 72],
        [hx + 64, hy - 72],
        [hx + 74, hy - 28],
        [hx + 56, hy - 44],
        [hx - 56, hy - 44],
      ],
      hair,
      8
    );

    // Peaked security guard cap
    p.poly(
      [
        [hx - 78, hy - 54],
        [hx - 64, hy - 108],
        [hx + 64, hy - 108],
        [hx + 78, hy - 54],
      ],
      capCol,
      9
    );
    // Gold cap badge
    p.ell(hx, hy - 80, 14, 14, "#facc15", 5);
    // Cap visor
    p.poly(
      [
        [hx - 78, hy - 54],
        [hx + 86, hy - 54],
        [hx + 94, hy - 40],
        [hx - 70, hy - 40],
      ],
      "#020617",
      7
    );

    const wide = mood === "shocked";
    const tired = mood === "tired" || mood === "skeptic";
    const lookY = pose === "look_clock" ? -5 : pose === "look_desk" ? 5 : 0;
    drawEye(p, hx - 22, hy - 4, 17, 17, blink, wide, tired, 3, lookY);
    drawEye(p, hx + 24, hy - 4, 17, 17, blink, wide, tired, 3, lookY);

    // Expressive Brows
    const browY = hy - 30;
    if (mood === "shocked") {
      p.stroke([[hx - 40, browY - 8], [hx - 8, browY - 14]], 6, INK);
      p.stroke([[hx + 8, browY - 14], [hx + 40, browY - 8]], 6, INK);
    } else if (mood === "skeptic") {
      p.stroke([[hx - 40, browY + 2], [hx - 8, browY - 6]], 6, INK);
      p.stroke([[hx + 8, browY + 2], [hx + 40, browY + 4]], 6, INK);
    } else if (mood === "tense") {
      p.stroke([[hx - 40, browY - 4], [hx - 8, browY + 4]], 6, INK);
      p.stroke([[hx + 8, browY + 4], [hx + 40, browY - 4]], 6, INK);
    } else {
      p.stroke([[hx - 38, browY], [hx - 8, browY - 2]], 6, INK);
      p.stroke([[hx + 8, browY - 2], [hx + 38, browY]], 6, INK);
    }

    // Nose & slight stubble shadow + Mouth
    p.stroke([[hx + 2, hy + 8], [hx + 8, hy + 22], [hx, hy + 26]], 5, INK);
    drawMouth(p, hx + 2, hy + 46, mouth, mood);

    if (sweat) {
      p.poly(
        [
          [hx - 62, hy - 32],
          [hx - 54, hy - 12],
          [hx - 62, hy - 4],
          [hx - 70, hy - 12],
        ],
        "#38bdf8",
        4
      );
    }
  }

  // Front arm + Flashlight
  if (pose === "hold_flashlight" || pose === "look_clock" || pose === "face_watcher") {
    p.line([[cx + 58, 570 + by], [cx + 115, 610 + by], [cx + 160, 585 + by]], shirt, 32);
    p.dot(cx + 160, 585 + by, 17, skin);
    // Flashlight body
    p.poly(
      rrectPts(cx + 150, 568 + by, cx + 210, 594 + by, 6),
      "#334155",
      6
    );
    p.poly(
      rrectPts(cx + 206, 562 + by, cx + 222, 600 + by, 4),
      flashlightOn ? "#fef08a" : "#64748b",
      5
    );
  } else if (pose === "reach_raindrop") {
    p.line([[cx + 58, 570 + by], [cx + 124, 515 + by], [cx + 175, 475 + by]], shirt, 32);
    p.dot(cx + 175, 475 + by, 17, skin);
  } else if (pose === "open_door") {
    p.line([[cx + 58, 570 + by], [cx + 126, 595 + by], [cx + 172, 615 + by]], shirt, 32);
    p.dot(cx + 172, 615 + by, 17, skin);
  } else {
    p.line([[cx + 56, 572 + by], [cx + 76, 678 + by], [cx + 56, 745 + by]], shirt, 32);
    p.dot(cx + 56, 745 + by, 17, skin);
  }
}

/**
 * Frozen Woman with Open Umbrella: locked mid-step on the street during the 25th hour.
 */
export function drawFrozenUmbrellaWoman(p: Pen): void {
  const cx = 300;
  const coat = "#be123c";
  const coatSh = mul(coat, SH_CLOTH);
  p.ol = 10;

  // Frozen mid-stride legs & boots
  p.line([[cx - 22, 742], [cx - 62, 945]], "#1e293b", 38);
  p.line([[cx + 22, 742], [cx + 66, 932]], "#0f172a", 38);
  p.poly(rrectPts(cx - 88, 938, cx - 36, 975, 10), "#0f172a", 9);
  p.poly(rrectPts(cx + 40, 922, cx + 92, 960, 10), "#020617", 9);

  // Coat torso
  p.poly(rrectPts(cx - 62, 540, cx + 62, 795, 22), coat, 10);
  // Scarf
  p.poly(rrectPts(cx - 34, 526, cx + 34, 560, 10), "#fde68a", 7);
  p.line([[cx - 54, 575], [cx - 86, 682], [cx - 68, 732]], coatSh, 28);
  p.dot(cx - 68, 732, 16, SKIN);

  // Head + hair bun
  p.line([[cx, 495], [cx, 548]], SKIN, 28);
  p.ell(cx - 56, 392, 26, 26, "#291810", 8);
  p.poly(superHeadPts(cx, 430, 70, 78), SKIN, 10);
  p.ell(cx, 382, 70, 32, "#291810", 9);
  drawEye(p, cx - 22, 424, 15, 15, 0, false, false, 2, 0);
  drawEye(p, cx + 22, 424, 15, 15, 0, false, false, 2, 0);
  p.stroke([[cx - 14, 464], [cx + 14, 464]], 5, INK);

  // Arm holding tilted open umbrella
  p.line([[cx + 52, 570], [cx + 106, 518], [cx + 124, 452]], coat, 28);
  p.dot(cx + 124, 452, 16, SKIN);
  p.stroke([[cx + 124, 462], [cx + 124, 212]], 8, "#1e293b");
  p.poly(
    [
      [cx - 30, 228],
      [cx + 45, 178],
      [cx + 124, 164],
      [cx + 205, 178],
      [cx + 278, 228],
    ],
    "#0ea5e9",
    9
  );
}

export interface WatcherOpts {
  mouth?: Viseme;
  breath?: number;
  blink?: number;
}

/**
 * Partially hidden figure sitting in the chair at the end of the alternate corridor.
 * Rendered with deep cool shadows and a subtle rim-lit jawline/collar so identity remains mysterious.
 */
export function drawWatcherFigure(p: Pen, opts: WatcherOpts = {}): void {
  const { mouth = "closed", breath = 0, blink = 0 } = opts;
  const cx = 300;
  const by = breath * 4;
  p.ol = 10;

  // Seated legs in dark slacks
  p.line([[cx - 32, 755 + by], [cx - 36, 945]], "#0f172a", 40);
  p.line([[cx + 32, 755 + by], [cx + 36, 945]], "#020617", 40);
  p.poly(rrectPts(cx - 64, 938, cx - 10, 975, 10), "#020617", 9);
  p.poly(rrectPts(cx + 10, 938, cx + 64, 975, 10), "#020617", 9);

  // Dark trench/uniform coat with subtle cold cyan rim highlight on right shoulder
  p.poly(rrectPts(cx - 72, 540 + by, cx + 72, 785 + by, 22), "#0f172a", 10);
  p.stroke([[cx + 68, 555 + by], [cx + 68, 765 + by]], 5, "#38bdf8");
  // Folded arms on lap
  p.line([[cx - 62, 575 + by], [cx - 86, 685 + by], [cx - 12, 710 + by]], "#1e293b", 30);
  p.line([[cx + 62, 575 + by], [cx + 86, 685 + by], [cx + 12, 710 + by]], "#0f172a", 30);

  // Collar & shadowed neck
  p.line([[cx, 492 + by], [cx, 552 + by]], "#0f172a", 34);
  p.poly([[cx - 28, 540 + by], [cx + 28, 540 + by], [cx, 588 + by]], "#334155", 6);

  // Shadowed head (upper half shrouded in deep shadow, lower jaw & glinting eyes visible)
  const hx = cx;
  const hy = 424 + by * 0.9;
  p.poly(superHeadPts(hx, hy, 74, 82), "#1e293b", 10);
  // Subtle cool rim along right cheek
  p.stroke([[hx + 58, hy - 20], [hx + 64, hy + 28], [hx + 34, hy + 68]], 6, "#7dd3fc");

  // Partially hidden eyes (narrowed, calm, glinting from shadow)
  if (blink < 0.5) {
    p.ell(hx - 22, hy - 2, 13, 6, "#e0f2fe", 4);
    p.ell(hx + 22, hy - 2, 13, 6, "#e0f2fe", 4);
    p.dot(hx - 20, hy - 2, 4, "#020617");
    p.dot(hx + 24, hy - 2, 4, "#020617");
  } else {
    p.stroke([[hx - 34, hy - 2], [hx - 10, hy - 2]], 4, "#38bdf8");
    p.stroke([[hx + 10, hy - 2], [hx + 34, hy - 2]], 4, "#38bdf8");
  }

  // Calm mouth for final line ("You're late. Your shift started an hour ago.")
  if (mouth === "open") {
    p.ell(hx, hy + 44, 16, 12, "#020617", 4);
    p.stroke([[hx - 14, hy + 36], [hx + 14, hy + 36]], 3, "#7dd3fc");
  } else if (mouth === "o") {
    p.ell(hx, hy + 44, 10, 12, "#020617", 4);
  } else if (mouth === "mid") {
    p.ell(hx, hy + 44, 14, 7, "#020617", 4);
  } else {
    p.stroke([[hx - 16, hy + 44], [hx, hy + 48], [hx + 16, hy + 44]], 5, "#94a3b8");
  }
}
