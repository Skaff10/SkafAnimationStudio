// Reusable 2D office cast for Bob Says So Episode 3 ("Rex the Office Intern") & future office stories.
// Built in the 600 x 1000 design space (soles at y = 975) using bridge/toon.ts Pen + plum ink outlines.
import { Pen, INK, SKIN, mul, shade } from "../../../apps/renderer/src/videos/bridge/toon";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.68, 0.70, 0.78];

const rad = (d: number) => (d * Math.PI) / 180;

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

export interface RexOpts {
  expr?: "deadpan" | "panic" | "awkward" | "chewing" | "slumped" | "proud";
  fernInMouth?: boolean;
  mascotMode?: boolean;
  blink?: number;
  armReach?: number;
}

/**
 * Green cartoon T-Rex intern in a crooked red tie + INTERN lanyard.
 * Soles at y = 975.
 */
export function drawRexIntern(p: Pen, opts: RexOpts = {}): void {
  const { expr = "deadpan", fernInMouth = false, mascotMode = false, blink = 0, armReach = 0 } = opts;
  const cx = 300;
  const green = "#4da656";
  const greenSh = "#378042";
  const belly = "#bce38d";

  p.ol = 10;

  // Big sweeping T-Rex tail curving behind to the left
  p.poly(
    [
      [cx - 60, 740],
      [cx - 195, 795],
      [cx - 265, 745],
      [cx - 210, 845],
      [cx - 55, 845],
    ],
    greenSh,
    10
  );

  // Sturdy dino legs & clawed feet (soles at y = 975)
  p.line([[cx - 42, 820], [cx - 46, 945]], green, 48);
  p.line([[cx + 42, 820], [cx + 48, 945]], greenSh, 48);
  p.poly(rrectPts(cx - 76, 932, cx - 10, 975, 12), green, 9);
  p.poly(rrectPts(cx + 12, 932, cx + 82, 975, 12), greenSh, 9);

  // Chunky dino torso + pale belly
  p.ell(cx, 705, 108, 145, green, 10);
  p.ell(cx + 22, 718, 66, 108, belly, 0);
  p.ell(cx, 705, 108, 145, null, 10);

  // Crooked red tie + INTERN lanyard
  p.stroke([[cx - 24, 575], [cx + 12, 650], [cx + 38, 575]], 6, "#1d4ed8");
  p.poly(rrectPts(cx - 4, 646, cx + 28, 682, 5), "#f8fafc", 6);
  // Red tie
  p.poly(
    [
      [cx + 14, 582],
      [cx + 32, 582],
      [cx + 42, 695],
      [cx + 26, 725],
      [cx + 8, 695],
    ],
    "#dc2626",
    8
  );

  // Mascot sash + giant foam finger
  if (mascotMode) {
    p.poly(
      [
        [cx - 78, 595],
        [cx - 46, 580],
        [cx + 88, 795],
        [cx + 56, 815],
      ],
      "#facc15",
      8
    );
  }

  // Tiny stubby T-Rex arms
  const reachX = armReach * 28;
  p.line([[cx - 56, 635], [cx - 88, 662], [cx - 74, 678]], green, 24);
  p.line([[cx + 68, 635], [cx + 106 + reachX, 655], [cx + 122 + reachX, 642]], green, 24);

  if (mascotMode) {
    // Giant blue foam "#1" finger on right hand
    p.poly(
      [
        [cx + 108, 652],
        [cx + 108, 555],
        [cx + 126, 485],
        [cx + 150, 485],
        [cx + 146, 565],
        [cx + 166, 585],
        [cx + 162, 652],
      ],
      "#2563eb",
      8
    );
  }

  // Neck connector between torso and head
  p.line([[cx - 8, 515], [cx - 4, 595]], green, 68);

  // Big boxy T-Rex snout & head
  const hx = cx + 18;
  const hy = 465;
  p.poly(
    [
      [hx - 96, hy - 86],
      [hx + 128, hy - 78],
      [hx + 146, hy + 8],
      [hx + 118, hy + 68],
      [hx - 78, hy + 72],
      [hx - 108, hy + 10],
    ],
    green,
    10
  );
  // Subtle jaw highlight
  p.poly(
    [
      [hx - 62, hy + 24],
      [hx + 124, hy + 22],
      [hx + 108, hy + 64],
      [hx - 68, hy + 66],
    ],
    belly,
    0
  );

  // Dorsal spine ridges on back of head
  for (let i = 0; i < 3; i++) {
    const sy = hy - 54 + i * 38;
    p.poly([[hx - 98, sy], [hx - 126, sy + 12], [hx - 96, sy + 26]], "#2e6b36", 7);
  }

  // Eyes
  const eyeY = hy - 36;
  for (const ex of [hx - 12, hx + 48]) {
    if (blink > 0.5) {
      p.stroke([[ex - 16, eyeY], [ex + 16, eyeY]], 8, INK);
    } else if (expr === "panic") {
      p.ell(ex, eyeY, 20, 24, WHITE, 7);
      p.dot(ex + 2, eyeY + 2, 7, INK);
    } else if (expr === "slumped" || expr === "deadpan") {
      p.ell(ex, eyeY, 17, 17, WHITE, 6);
      p.dot(ex + 2, eyeY + 3, 7, INK);
      p.poly([[ex - 19, eyeY - 19], [ex + 19, eyeY - 19], [ex + 19, eyeY - 2], [ex - 19, eyeY - 2]], green, 0);
      p.stroke([[ex - 18, eyeY - 2], [ex + 18, eyeY - 2]], 7, INK);
    } else {
      p.ell(ex, eyeY, 18, 19, WHITE, 7);
      p.dot(ex + 2, eyeY + 2, 7.5, INK);
    }
    const tilt = expr === "panic" ? -6 : expr === "slumped" ? -4 : 2;
    p.stroke([[ex - 16, eyeY - 24 + tilt], [ex + 16, eyeY - 24]], 8, INK);
  }

  // Mouth + teeth
  if (expr === "panic") {
    p.ell(hx + 45, hy + 26, 64, 24, MOUTH_DARK, 7);
    p.poly([[hx + 5, hy + 6], [hx + 18, hy + 22], [hx + 30, hy + 6]], WHITE, 4);
    p.poly([[hx + 55, hy + 6], [hx + 68, hy + 22], [hx + 80, hy + 6]], WHITE, 4);
  } else if (expr === "proud") {
    p.arc(hx + 36, hy + 18, 48, 16, 10, 170, 8, INK);
  } else {
    p.stroke([[hx - 14, hy + 24], [hx + 112, hy + 22]], 8, INK);
    p.poly([[hx + 28, hy + 24], [hx + 38, hy + 40], [hx + 48, hy + 24]], WHITE, 4);
    p.poly([[hx + 72, hy + 23], [hx + 82, hy + 39], [hx + 92, hy + 23]], WHITE, 4);
  }

  if (fernInMouth) {
    p.poly(
      [
        [hx + 88, hy + 26],
        [hx + 158, hy + 8],
        [hx + 136, hy + 38],
        [hx + 164, hy + 52],
        [hx + 92, hy + 42],
      ],
      "#16a34a",
      7
    );
  }
}

export interface HrOpts {
  expr?: "polite" | "talking" | "serious";
  blink?: number;
  mouthOpen?: number;
}

/**
 * Corporate HR Manager in teal blazer, glasses, clipboard. Soles at y = 975.
 */
export function drawHrManager(p: Pen, opts: HrOpts = {}): void {
  const { expr = "polite", blink = 0, mouthOpen = 0 } = opts;
  const cx = 300;
  const skin = "#f6d2b4";
  const skinSh = mul(skin, SH_SKIN);
  const blazer = "#0f766e";
  const blazerSh = mul(blazer, SH_CLOTH);

  p.ol = 10;

  // Legs & heels
  p.line([[cx - 32, 710], [cx - 34, 945]], "#1e293b", 34);
  p.line([[cx + 32, 710], [cx + 36, 945]], "#0f172a", 34);
  p.ell(cx - 38, 958, 26, 16, "#1a1822", 8);
  p.ell(cx + 40, 958, 26, 16, "#1a1822", 8);

  // Blazer
  p.poly(rrectPts(cx - 74, 460, cx + 74, 722, 26), blazer, 10);
  p.poly([[cx + 16, 464], [cx + 72, 464], [cx + 72, 718], [cx + 16, 718]], blazerSh, 0);
  p.poly([[cx - 24, 462], [cx + 24, 462], [cx, 560]], WHITE, 7);

  // Arms + clipboard
  p.line([[cx - 68, 485], [cx - 98, 590], [cx - 72, 650]], blazer, 28);
  p.poly(rrectPts(cx - 108, 600, cx - 36, 682, 6), "#b45309", 7);
  p.poly(rrectPts(cx - 100, 610, cx - 44, 672, 3), WHITE, 0);
  p.dot(cx - 72, 648, 15, skin);

  p.line([[cx + 68, 485], [cx + 104, 580], [cx + 124, 540]], blazerSh, 28);
  p.dot(cx + 126, 538, 15, skin);

  // Head + bun
  const hx = cx;
  const hy = 355;
  p.ell(hx, hy - 98, 38, 34, "#7c2d12", 9);
  p.ell(hx, hy + 6, 84, 92, skin, 10);
  p.ell(hx + 30, hy + 18, 44, 68, skinSh, 0);
  p.ell(hx, hy + 6, 84, 92, null, 10);
  p.poly([[hx - 84, hy - 28], [hx - 54, hy - 94], [hx + 54, hy - 94], [hx + 84, hy - 28], [hx, hy - 56]], "#7c2d12", 9);

  // Glasses + eyes
  for (const side of [-1, 1] as const) {
    const ex = hx + side * 34;
    if (blink > 0.5) {
      p.stroke([[ex - 14, hy + 2], [ex + 14, hy + 2]], 7, INK);
    } else {
      p.ell(ex, hy + 2, 16, 16, WHITE, 6);
      p.dot(ex, hy + 3, 6.5, INK);
    }
    p.poly(rrectPts(ex - 22, hy - 16, ex + 22, hy + 18, 6), null, 6);
  }
  p.stroke([[hx - 12, hy], [hx + 12, hy]], 6, INK);

  // Mouth
  if (mouthOpen > 0.15 || expr === "talking") {
    p.ell(hx, hy + 52, 16, 8 + mouthOpen * 14, MOUTH_DARK, 6);
  } else if (expr === "serious") {
    p.stroke([[hx - 18, hy + 52], [hx + 18, hy + 52]], 7, INK);
  } else {
    p.arc(hx, hy + 44, 18, 10, 15, 165, 7, INK);
  }
}

export interface CoworkerOpts {
  expr?: "shocked" | "talking";
  blink?: number;
  mouthOpen?: number;
}

/**
 * Shocked office coworker in rolled-up button-down shirt holding a coffee mug. Soles at y = 975.
 */
export function drawOfficeCoworker(p: Pen, opts: CoworkerOpts = {}): void {
  const { expr = "shocked", blink = 0, mouthOpen = 0 } = opts;
  const cx = 300;
  const skin = "#f4cba8";
  const shirt = "#60a5fa";
  const shirtSh = mul(shirt, SH_CLOTH);

  p.ol = 10;

  p.line([[cx - 34, 710], [cx - 36, 945]], "#334155", 36);
  p.line([[cx + 34, 710], [cx + 38, 945]], "#1e293b", 36);
  p.ell(cx - 40, 958, 28, 16, "#1f2937", 8);
  p.ell(cx + 42, 958, 28, 16, "#1f2937", 8);

  p.poly(rrectPts(cx - 74, 460, cx + 74, 722, 26), shirt, 10);
  p.poly([[cx + 16, 464], [cx + 72, 464], [cx + 72, 718], [cx + 16, 718]], shirtSh, 0);

  // Left arm pointing shocked
  p.line([[cx - 68, 485], [cx - 125, 495], [cx - 155, 468]], shirt, 28);
  p.dot(cx - 158, 466, 15, skin);

  // Right arm holding mug
  p.line([[cx + 68, 485], [cx + 98, 575], [cx + 72, 620]], shirtSh, 28);
  p.poly(rrectPts(cx + 44, 590, cx + 88, 638, 6), WHITE, 7);
  p.dot(cx + 72, 620, 15, skin);

  // Head
  const hx = cx;
  const hy = 355;
  p.ell(hx, hy + 6, 84, 92, skin, 10);
  p.poly([[hx - 86, hy - 35], [hx - 58, hy - 102], [hx + 62, hy - 96], [hx + 86, hy - 32], [hx + 18, hy - 58]], "#3f2718", 9);

  for (const side of [-1, 1] as const) {
    const ex = hx + side * 34;
    if (blink > 0.5) {
      p.stroke([[ex - 14, hy + 2], [ex + 14, hy + 2]], 7, INK);
    } else {
      p.ell(ex, hy + 2, 18, 22, WHITE, 7);
      p.dot(ex, hy + 3, 7, INK);
    }
    p.stroke([[ex - 16, hy - 28], [ex + 16, hy - 22]], 8, INK);
  }

  if (mouthOpen > 0.15 || expr === "talking") {
    p.ell(hx, hy + 52, 18, 10 + mouthOpen * 16, MOUTH_DARK, 6);
    p.ell(hx, hy + 58, 10, 6, TONGUE, 0);
  } else {
    p.ell(hx, hy + 52, 16, 20, MOUTH_DARK, 7);
  }
}
