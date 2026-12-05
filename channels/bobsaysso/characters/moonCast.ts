// Reusable 2D cast & 2D VFX for Bob Says So Episode 4 ("The Man Who Accidentally Created a Second Moon").
// Built in the 600 x 1000 design space (soles at y = 975) using bridge/toon.ts Pen + #241726 plum ink.
import { Pen, INK, SKIN, mul } from "../../../apps/renderer/src/videos/bridge/toon";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.66, 0.68, 0.78];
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
  const r = wide ? ry * 1.25 : ry;
  p.ell(ex, ey, rx, r, WHITE, 6);
  p.dot(ex + 3, ey + lookY, wide ? 6.5 : 8, INK);
  if (!wide) {
    // Deadpan/relaxed upper lid
    p.poly(
      [
        [ex - rx, ey - r],
        [ex + rx, ey - r],
        [ex + rx, ey - r * 0.2],
        [ex - rx, ey - r * 0.2],
      ],
      mul(SKIN, SH_SKIN),
      0
    );
    p.stroke([[ex - rx, ey - r * 0.2], [ex + rx, ey - r * 0.2]], 5, INK);
  }
};

export interface InventorOpts {
  pose?: "proud" | "reach_switch" | "brace_surge" | "hold_mug" | "switch_off" | "watch_window";
  gogglesDown?: boolean;
  breath?: number;
  wind?: number;
  blink?: number;
  sweat?: boolean;
  backView?: boolean;
}

/**
 * Ordinary relatable inventor in rolled-sleeve denim/flannel shirt, grease-stained canvas apron,
 * and brass safety goggles. Soles at y = 975.
 */
export function drawInventor(p: Pen, opts: InventorOpts = {}): void {
  const {
    pose = "proud",
    gogglesDown = false,
    breath = 0,
    wind = 0,
    blink = 0,
    sweat = false,
    backView = false,
  } = opts;

  const cx = 300;
  const by = breath * 5;
  const shirt = "#3b82f6";
  const shirtSh = mul(shirt, SH_CLOTH);
  const apron = "#92400e";
  const apronSh = "#78350f";
  const pants = "#334155";
  const pantsSh = "#1e293b";
  const skin = SKIN;
  const hair = "#451a03";

  p.ol = 10;

  // Boots & work pants (soles at y = 975)
  const stride = pose === "brace_surge" ? 24 : 0;
  p.line([[cx - 28 - stride * 0.5, 755 + by], [cx - 34 - stride, 945]], pants, 44);
  p.line([[cx + 28 + stride * 0.5, 755 + by], [cx + 34 + stride, 945]], pantsSh, 44);
  p.poly(rrectPts(cx - 64 - stride, 935, cx - 4 - stride, 975, 11), "#1e293b", 9);
  p.poly(rrectPts(cx + 4 + stride, 935, cx + 66 + stride, 975, 11), "#0f172a", 9);

  // Back arm (left)
  if (pose === "brace_surge") {
    p.line([[cx - 62, 575 + by], [cx - 125, 520 + by], [cx - 148, 468 + by]], shirtSh, 32);
    p.dot(cx - 148, 468 + by, 18, skin);
  } else if (pose === "proud") {
    p.line([[cx - 58, 578 + by], [cx - 98, 655 + by], [cx - 68, 705 + by]], shirtSh, 32);
    p.dot(cx - 68, 705 + by, 18, skin);
  } else {
    p.line([[cx - 56, 578 + by], [cx - 82, 680 + by], [cx - 62, 745 + by]], shirtSh, 32);
    p.dot(cx - 62, 745 + by, 18, skin);
  }

  // Torso (shirt + canvas apron)
  p.poly(rrectPts(cx - 68, 548 + by, cx + 68, 765 + by, 28), shirt, 10);
  if (!backView) {
    p.poly(rrectPts(cx - 52, 568 + by, cx + 52, 795 + by, 16), apron, 9);
    // Apron pocket + wrench sticking out
    p.poly(rrectPts(cx - 26, 665 + by, cx + 26, 712 + by, 6), apronSh, 6);
    p.line([[cx + 8, 665 + by], [cx + 18, 632 + by]], "#cbd5e1", 10);
  }

  // Neck
  p.line([[cx, 495 + by], [cx, 558 + by]], skin, 34);

  // Head
  const hx = cx + (pose === "brace_surge" ? -8 : 4);
  const hy = 430 + by * 0.9;
  const hpts = superHeadPts(hx, hy, 78, 86);
  p.poly(hpts, skin, 10);

  if (backView) {
    // Full back-of-head messy hair
    p.ell(hx, hy - 14, 78, 76, hair, 10);
    p.poly(
      [
        [hx - 52, hy - 72],
        [hx - 20, hy - 108],
        [hx + 12, hy - 82],
        [hx + 45, hy - 105],
        [hx + 60, hy - 65],
      ],
      hair,
      9
    );
  } else {
    // Wind-swept messy hair spikes
    const wShift = wind * 32;
    p.poly(
      [
        [hx - 74, hy - 34],
        [hx - 82 - wShift * 0.6, hy - 76],
        [hx - 38 - wShift * 0.8, hy - 96],
        [hx - 12 - wShift, hy - 118],
        [hx + 22 - wShift * 0.8, hy - 98],
        [hx + 58 - wShift * 0.5, hy - 108],
        [hx + 76, hy - 54],
        [hx + 76, hy - 22],
        [hx - 72, hy - 22],
      ],
      hair,
      9
    );

    // Eyes
    const ey = hy - 8;
    const wide = pose === "brace_surge";
    const lookY = pose === "watch_window" ? -4 : 0;
    drawEye(p, hx - 24, ey, 17, 17, blink, wide, lookY);
    drawEye(p, hx + 26, ey, 17, 17, blink, wide, lookY);

    // Eyebrows
    if (pose === "brace_surge") {
      p.stroke([[hx - 40, ey - 28], [hx - 12, ey - 36]], 6, INK);
      p.stroke([[hx + 12, ey - 36], [hx + 42, ey - 28]], 6, INK);
    } else if (pose === "switch_off" || pose === "hold_mug") {
      p.stroke([[hx - 38, ey - 22], [hx - 10, ey - 27]], 6, INK);
      p.stroke([[hx + 12, ey - 27], [hx + 40, ey - 22]], 6, INK);
    } else {
      p.stroke([[hx - 38, ey - 26], [hx - 10, ey - 26]], 6, INK);
      p.stroke([[hx + 12, ey - 26], [hx + 40, ey - 26]], 6, INK);
    }

    // Nose
    p.stroke([[hx + 2, ey + 6], [hx + 12, ey + 20], [hx + 2, ey + 24]], 6, INK);

    // Mouth
    if (pose === "brace_surge") {
      p.ell(hx + 2, hy + 46, 20, 14, MOUTH_DARK, 6);
      p.ell(hx + 2, hy + 53, 12, 6, TONGUE, 0);
    } else if (pose === "proud") {
      p.arc(hx + 2, hy + 38, 22, 12, 15, 165, 6, INK);
    } else if (pose === "switch_off" || pose === "watch_window") {
      p.stroke([[hx - 14, hy + 46], [hx + 16, hy + 46]], 6, INK);
    } else {
      p.stroke([[hx - 12, hy + 44], [hx + 14, hy + 48]], 6, INK);
    }

    // Brass safety goggles (forehead vs over eyes)
    const gy = gogglesDown ? ey : hy - 54;
    p.stroke([[hx - 78, gy], [hx + 78, gy]], 9, "#78350f");
    p.ell(hx - 24, gy, 24, 20, gogglesDown ? "rgba(186,230,253,0.45)" : "#7dd3fc", 7);
    p.ell(hx + 26, gy, 24, 20, gogglesDown ? "rgba(186,230,253,0.45)" : "#7dd3fc", 7);

    // Sweat drop
    if (sweat) {
      p.poly(
        [
          [hx + 66, hy - 34],
          [hx + 78, hy - 14],
          [hx + 66, hy - 2],
          [hx + 54, hy - 14],
        ],
        "#38bdf8",
        5
      );
    }
  }

  // Front arm (right)
  if (pose === "reach_switch" || pose === "switch_off") {
    const handY = pose === "reach_switch" ? 545 + by : 625 + by;
    p.line([[cx + 58, 578 + by], [cx + 128, 590 + by], [cx + 178, handY]], shirt, 32);
    p.dot(cx + 182, handY, 19, skin);
  } else if (pose === "hold_mug") {
    p.line([[cx + 58, 578 + by], [cx + 108, 655 + by], [cx + 132, 615 + by]], shirt, 32);
    p.dot(cx + 134, 615 + by, 18, skin);
    // Coffee mug
    p.poly(rrectPts(cx + 122, 572 + by, cx + 164, 622 + by, 6), "#f8fafc", 6);
  } else if (pose === "brace_surge") {
    p.line([[cx + 58, 578 + by], [cx + 118, 535 + by], [cx + 142, 482 + by]], shirt, 32);
    p.dot(cx + 142, 482 + by, 18, skin);
  } else {
    p.line([[cx + 58, 578 + by], [cx + 96, 655 + by], [cx + 68, 705 + by]], shirt, 32);
    p.dot(cx + 68, 705 + by, 18, skin);
  }
}

export interface AstronomerOpts {
  mouthOpen?: number;
  blink?: number;
  breath?: number;
}

/**
 * Shocked observatory astronomer in white lab coat & round glasses. Soles at y = 975.
 */
export function drawAstronomer(p: Pen, opts: AstronomerOpts = {}): void {
  const { mouthOpen = 0, blink = 0, breath = 0 } = opts;
  const cx = 300;
  const by = breath * 4;
  p.ol = 10;

  // Legs & shoes
  p.line([[cx - 26, 760 + by], [cx - 30, 945]], "#1e293b", 40);
  p.line([[cx + 26, 760 + by], [cx + 30, 945]], "#0f172a", 40);
  p.poly(rrectPts(cx - 58, 938, cx - 2, 975, 10), "#0f172a", 8);
  p.poly(rrectPts(cx + 2, 938, cx + 60, 975, 10), "#0f172a", 8);

  // White lab coat
  p.poly(rrectPts(cx - 66, 550 + by, cx + 66, 795 + by, 24), "#f8fafc", 10);
  // Teal tie
  p.poly([[cx - 10, 560 + by], [cx + 10, 560 + by], [cx + 14, 675 + by], [cx, 695 + by], [cx - 14, 675 + by]], "#0284c7", 6);

  // Arms holding clipboard / gesturing in shock
  p.line([[cx - 56, 580 + by], [cx - 115, 535 + by], [cx - 135, 485 + by]], "#e2e8f0", 30);
  p.dot(cx - 135, 485 + by, 17, SKIN);
  p.line([[cx + 56, 580 + by], [cx + 115, 535 + by], [cx + 135, 485 + by]], "#f8fafc", 30);
  p.dot(cx + 135, 485 + by, 17, SKIN);

  // Neck & head
  p.line([[cx, 495 + by], [cx, 555 + by]], SKIN, 32);
  const hy = 432 + by * 0.9;
  p.poly(superHeadPts(cx, hy, 74, 82), SKIN, 10);

  // Tuft of silver-brown hair
  p.poly([[cx - 72, hy - 32], [cx - 55, hy - 92], [cx, hy - 102], [cx + 55, hy - 90], [cx + 72, hy - 32]], "#64748b", 9);

  // Wide shocked eyes + round glasses
  drawEye(p, cx - 24, hy - 10, 17, 17, blink, true);
  drawEye(p, cx + 26, hy - 10, 17, 17, blink, true);
  p.ell(cx - 24, hy - 10, 23, 23, null, 5);
  p.ell(cx + 26, hy - 10, 23, 23, null, 5);
  p.stroke([[cx - 1, hy - 10], [cx + 3, hy - 10]], 5, INK);

  // Mouth (lip-synced)
  const mh = 10 + mouthOpen * 20;
  p.ell(cx + 2, hy + 44, 18, mh, MOUTH_DARK, 6);
  if (mouthOpen > 0.25) {
    p.ell(cx + 2, hy + 44 + mh * 0.45, 11, mh * 0.35, TONGUE, 0);
  }
}

export interface NewsAnchorOpts {
  mouthOpen?: number;
  blink?: number;
}

/**
 * Crisp TV News Anchor bust for overlay / monitor reaction. Soles at y = 975.
 */
export function drawNewsAnchor(p: Pen, opts: NewsAnchorOpts = {}): void {
  const { mouthOpen = 0, blink = 0 } = opts;
  const cx = 300;
  p.ol = 10;

  // Broadcast jacket bust
  p.poly(rrectPts(cx - 88, 560, cx + 88, 845, 28), "#1e3a8a", 10);
  p.poly([[cx - 24, 560], [cx + 24, 560], [cx, 665]], "#f8fafc", 7);

  // Neck & head
  p.line([[cx, 495], [cx, 565]], SKIN, 32);
  const hy = 430;
  p.poly(superHeadPts(cx, hy, 74, 82), SKIN, 10);
  p.poly([[cx - 78, hy - 20], [cx - 65, hy - 96], [cx, hy - 106], [cx + 68, hy - 94], [cx + 80, hy - 18]], "#451a03", 9);

  drawEye(p, cx - 24, hy - 8, 16, 16, blink, false);
  drawEye(p, cx + 26, hy - 8, 16, 16, blink, false);
  p.stroke([[cx - 38, hy - 26], [cx - 10, hy - 28]], 6, INK);
  p.stroke([[cx + 12, hy - 28], [cx + 40, hy - 26]], 6, INK);

  // Headset mic
  p.stroke([[cx - 72, hy - 4], [cx - 48, hy + 38], [cx - 12, hy + 44]], 6, "#0f172a");
  p.dot(cx - 10, hy + 44, 8, "#38bdf8");

  const mh = 6 + mouthOpen * 16;
  p.ell(cx + 2, hy + 44, 17, mh, MOUTH_DARK, 6);
  if (mouthOpen > 0.25) {
    p.ell(cx + 2, hy + 44 + mh * 0.4, 10, mh * 0.35, TONGUE, 0);
  }
}

/**
 * Silhouetted sky-watcher pointing upward at the twin moons. Soles at y = 975.
 */
export function drawSkyWatcher(p: Pen, pointingOffset = 0): void {
  const cx = 300;
  p.ol = 0;
  const col = "#090d16";
  p.line([[cx - 22, 760], [cx - 28, 975]], col, 40, false);
  p.line([[cx + 22, 760], [cx + 28, 975]], col, 40, false);
  p.poly(rrectPts(cx - 58, 550, cx + 58, 775, 22), col, 0);
  p.ell(cx, 448, 56, 62, col, 0);
  // Pointing arm raised toward the sky
  p.line([[cx + 42, 575], [cx + 95, 455 + pointingOffset], [cx + 128, 355 + pointingOffset]], col, 28, false);
  p.line([[cx - 42, 575], [cx - 64, 685]], col, 28, false);
}

/**
 * 2D Lightning burst Fx billboard for surge frames.
 */
export function drawLightningBurst(p: Pen, seed = 0): void {
  const cx = 256, cy = 256;
  p.ol = 0;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.7;
    const r1 = 75, r2 = 145, r3 = 225;
    const pts: P2[] = [
      [cx + Math.cos(a) * 20, cy + Math.sin(a) * 20],
      [cx + Math.cos(a + 0.16) * r1, cy + Math.sin(a + 0.16) * r1],
      [cx + Math.cos(a - 0.14) * r2, cy + Math.sin(a - 0.14) * r2],
      [cx + Math.cos(a + 0.08) * r3, cy + Math.sin(a + 0.08) * r3],
    ];
    p.stroke(pts, 12, "#38bdf8");
    p.stroke(pts, 5, "#ffffff");
  }
}

/**
 * 2D Shock lines Fx billboard for astronomer panic.
 */
export function drawShockLines(p: Pen): void {
  const cx = 256, cy = 256;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.stroke(
      [
        [cx + Math.cos(a) * 115, cy + Math.sin(a) * 115],
        [cx + Math.cos(a) * 210, cy + Math.sin(a) * 210],
      ],
      10,
      "#facc15"
    );
  }
}
