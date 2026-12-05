// Reusable 2D cast for Bob Says So Episode 2 ("The One-Sock Hostage Siege") & future suburban/police stories.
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

const drawSweatDrops = (p: Pen, cx: number, cy: number, phase: number) => {
  const drops: [number, number, number][] = [
    [cx - 68, cy - 34 + (phase % 1) * 32, 0.9],
    [cx + 72, cy - 16 + ((phase + 0.45) % 1) * 36, 1.0],
    [cx - 52, cy + 16 + ((phase + 0.72) % 1) * 28, 0.75],
  ];
  for (const [dx, dy, sc] of drops) {
    const r = 10 * sc;
    p.poly(
      [
        [dx, dy - r * 1.6],
        [dx + r, dy + r * 0.3],
        [dx + r * 0.7, dy + r * 1.1],
        [dx, dy + r * 1.25],
        [dx - r * 0.7, dy + r * 1.1],
        [dx - r, dy + r * 0.3],
      ],
      "#8be4ff",
      5
    );
    p.dot(dx - r * 0.25, dy + r * 0.2, r * 0.25, WHITE);
  }
};

const drawEyePair = (
  p: Pen,
  cx: number,
  cy: number,
  spread: number,
  mode: "deadpan" | "wide" | "half" | "blink" | "defeated",
  browTilt = 0
) => {
  for (const side of [-1, 1] as const) {
    const ex = cx + side * spread;
    if (mode === "blink") {
      p.stroke([[ex - 16, cy], [ex + 16, cy]], 8, INK);
    } else if (mode === "wide") {
      p.ell(ex, cy, 18, 22, WHITE, 7);
      p.dot(ex + 2, cy + 2, 7.5, INK);
      p.dot(ex - 2, cy - 4, 2.5, WHITE);
    } else if (mode === "half" || mode === "deadpan") {
      p.ell(ex, cy, 17, 17, WHITE, 6);
      p.dot(ex + 1, cy + 3, 7, INK);
      // Heavy flat upper lid for deadpan / cartel boss authority
      p.poly(
        [
          [ex - 19, cy - 19],
          [ex + 19, cy - 19],
          [ex + 19, cy - 1],
          [ex - 19, cy - 1],
        ],
        mul(SKIN, SH_SKIN),
        0
      );
      p.stroke([[ex - 18, cy - 1], [ex + 18, cy - 1]], 7, INK);
    } else {
      // defeated
      p.ell(ex, cy + 2, 16, 15, WHITE, 6);
      p.dot(ex, cy + 4, 6.5, INK);
      p.stroke([[ex - 17, cy - 4], [ex + 17, cy - 1]], 6, INK);
    }
    const by = cy - 26 + (side === -1 ? browTilt : -browTilt * 0.5);
    p.stroke([[ex - 17, by], [ex + 17, by + side * browTilt * 0.4]], 8, INK);
  }
};

const drawMouth = (p: Pen, cx: number, cy: number, open: number, kind: "flat" | "frown" | "talk" | "smug") => {
  if (open > 0.15 || kind === "talk") {
    const h = 8 + open * 16;
    p.ell(cx, cy + 4, 18, h, MOUTH_DARK, 6);
    if (h > 12) p.ell(cx, cy + 4 + h * 0.45, 11, h * 0.35, TONGUE, 0);
    return;
  }
  if (kind === "frown") {
    p.arc(cx, cy + 16, 18, 12, 200, 340, 7, INK);
  } else if (kind === "smug") {
    p.stroke([[cx - 16, cy + 4], [cx + 4, cy + 4], [cx + 18, cy - 2]], 7, INK);
  } else {
    p.stroke([[cx - 16, cy + 4], [cx + 16, cy + 4]], 7, INK);
  }
};

export interface ToddlerOpts {
  expr?: "deadpan" | "smug" | "commanding";
  holdJuice?: boolean;
  showSockFoot?: boolean;
  blink?: number;
  lean?: number;
}

/**
 * 3-year-old "Cartel Boss" toddler in denim overalls, striped tee, juice box,
 * and optional oversized adult sock on one foot. Soles at y = 975.
 */
export function drawToddlerBoss(p: Pen, opts: ToddlerOpts = {}): void {
  const { expr = "deadpan", holdJuice = true, showSockFoot = true, blink = 0, lean = 0 } = opts;
  const cx = 300 + lean * 12;
  const skin = SKIN;
  const skinSh = mul(skin, SH_SKIN);
  const denim = "#3b5f9e";
  const denimSh = mul(denim, SH_CLOTH);

  p.ol = 10;

  // Legs & feet (soles at y = 975)
  p.line([[cx - 44, 835], [cx - 48, 945]], denim, 38);
  p.line([[cx + 44, 835], [cx + 50, 945]], denimSh, 38);

  // Left foot: bare/sneaker; Right foot: oversized adult striped sock if enabled
  p.ell(cx - 54, 958, 30, 18, "#e04f44", 8);
  if (showSockFoot) {
    // Oversized adult cream-and-navy sock flopping off the tiny foot
    p.poly(
      [
        [cx + 26, 916],
        [cx + 76, 916],
        [cx + 96, 956],
        [cx + 88, 976],
        [cx + 24, 974],
      ],
      "#f5efe2",
      9
    );
    p.stroke([[cx + 30, 928], [cx + 72, 928]], 8, "#253b6e");
    p.stroke([[cx + 32, 940], [cx + 76, 940]], 7, "#c9403a");
  } else {
    p.ell(cx + 54, 958, 30, 18, "#e04f44", 8);
  }

  // Torso (striped shirt + overalls)
  p.poly(rrectPts(cx - 88, 650, cx + 88, 845, 36), "#f5ebd6", 10);
  for (const sy of [682, 712, 742]) {
    p.stroke([[cx - 76, sy], [cx + 76, sy]], 11, "#d95b43");
  }
  // Overalls bib + straps
  p.poly(rrectPts(cx - 84, 710, cx + 84, 850, 30), denim, 10);
  p.poly(
    [
      [cx + 25, 712],
      [cx + 82, 712],
      [cx + 82, 848],
      [cx + 25, 848],
    ],
    denimSh,
    0
  );
  p.line([[cx - 56, 655], [cx - 50, 715]], denim, 22);
  p.line([[cx + 56, 655], [cx + 50, 715]], denim, 22);
  p.dot(cx - 50, 720, 8, "#f2c14e");
  p.dot(cx + 50, 720, 8, "#f2c14e");

  // Left arm resting on hip/cushion
  p.line([[cx - 82, 680], [cx - 120, 755], [cx - 95, 795]], "#f5ebd6", 28);
  p.dot(cx - 95, 798, 17, skin);

  // Right arm holding juice box
  p.line([[cx + 82, 680], [cx + 128, 740], [cx + 108, 710]], "#f5ebd6", 28);
  if (holdJuice) {
    // Tiny juice box with bent white straw
    p.stroke([[cx + 116, 668], [cx + 116, 636], [cx + 88, 616]], 7, WHITE);
    p.poly(rrectPts(cx + 96, 668, cx + 144, 738, 6), "#ff9f2e", 8);
    p.poly(rrectPts(cx + 104, 686, cx + 136, 716, 4), "#ffe46b", 0);
  }
  p.dot(cx + 104, 712, 17, skin);

  // Big toddler head
  const hx = cx;
  const hy = 528;
  p.ell(hx, hy, 122, 114, skin, 11);
  // Subtle right-side shadow crescent
  p.ell(hx + 45, hy + 18, 66, 86, skinSh, 0);
  p.ell(hx, hy, 122, 114, null, 11);

  // Ears
  p.ell(hx - 120, hy + 10, 18, 24, skin, 8);
  p.ell(hx + 120, hy + 10, 18, 24, skinSh, 8);

  // Wispy brown toddler hair tuft
  p.poly(
    [
      [hx - 95, hy - 64],
      [hx - 48, hy - 118],
      [hx - 8, hy - 102],
      [hx + 22, hy - 126],
      [hx + 66, hy - 104],
      [hx + 100, hy - 62],
      [hx + 40, hy - 78],
      [hx - 35, hy - 80],
    ],
    "#5c3a24",
    9
  );

  const eyeMode = blink > 0.5 ? "blink" : "deadpan";
  const browTilt = expr === "commanding" ? 6 : 2;
  drawEyePair(p, hx, hy + 2, 46, eyeMode, browTilt);
  drawMouth(p, hx, hy + 56, 0, expr === "smug" ? "smug" : "flat");
}

export interface MargueriteOpts {
  expr?: "stoic" | "talking" | "sweating" | "defeated";
  prop?: "none" | "bullhorn" | "crayon";
  sweat?: number;
  blink?: number;
  mouthOpen?: number;
}

/**
 * Retired FBI Negotiator Marguerite: late 50s, silver-streaked bob, sharp navy blazer,
 * FBI badge lanyard, optional bullhorn or giant red crayon. Soles at y = 975.
 */
export function drawMarguerite(p: Pen, opts: MargueriteOpts = {}): void {
  const { expr = "stoic", prop = "none", sweat = 0, blink = 0, mouthOpen = 0 } = opts;
  const cx = 300;
  const skin = "#f5cfb0";
  const skinSh = mul(skin, SH_SKIN);
  const blazer = "#1f3254";
  const blazerSh = mul(blazer, SH_CLOTH);
  const slacks = "#283244";

  p.ol = 10;

  // Legs & sensible low heels (soles at y = 975)
  p.line([[cx - 34, 710], [cx - 36, 945]], slacks, 36);
  p.line([[cx + 34, 710], [cx + 38, 945]], mul(slacks, SH_CLOTH), 36);
  p.ell(cx - 42, 958, 28, 16, "#1a1822", 8);
  p.ell(cx + 44, 958, 28, 16, "#1a1822", 8);

  // Blazer torso + white blouse V-neck + FBI lanyard
  p.poly(rrectPts(cx - 78, 455, cx + 78, 725, 28), blazer, 10);
  p.poly(
    [
      [cx + 18, 460],
      [cx + 76, 460],
      [cx + 76, 722],
      [cx + 18, 722],
    ],
    blazerSh,
    0
  );
  // White blouse V
  p.poly([[cx - 26, 458], [cx + 26, 458], [cx, 565]], "#f4f6fa", 7);
  // Lanyard + gold badge
  p.stroke([[cx - 22, 458], [cx, 545], [cx + 22, 458]], 5, "#2b5aa6");
  p.poly(rrectPts(cx - 14, 545, cx + 14, 578, 4), "#f0c850", 6);

  // Left arm
  p.line([[cx - 72, 480], [cx - 104, 595], [cx - 82, 665]], blazer, 30);
  p.dot(cx - 82, 668, 16, skin);

  // Right arm + prop
  if (prop === "bullhorn") {
    p.line([[cx + 72, 480], [cx + 122, 505], [cx + 92, 405]], blazerSh, 30);
    // Bullhorn cone pointing right/up
    p.poly(
      [
        [cx + 76, 378],
        [cx + 182, 344],
        [cx + 182, 434],
        [cx + 76, 404],
      ],
      "#e8edf5",
      9
    );
    p.poly(rrectPts(cx + 174, 342, cx + 190, 436, 4), "#d93b3b", 7);
    p.dot(cx + 90, 408, 16, skin);
  } else if (prop === "crayon") {
    p.line([[cx + 72, 480], [cx + 118, 565], [cx + 88, 635]], blazerSh, 30);
    // Giant red crayon angled down
    p.poly(
      [
        [cx + 74, 588],
        [cx + 104, 574],
        [cx + 142, 654],
        [cx + 132, 682],
        [cx + 110, 668],
      ],
      "#e03e3e",
      8
    );
    p.dot(cx + 90, 628, 16, skin);
  } else {
    p.line([[cx + 72, 480], [cx + 104, 595], [cx + 84, 665]], blazerSh, 30);
    p.dot(cx + 84, 668, 16, skin);
  }

  // Head & silver-streaked bob
  const hx = cx;
  const hy = 355;
  // Back hair bob
  p.poly(rrectPts(hx - 102, hy - 95, hx + 102, hy + 88, 44), "#464b5c", 10);
  // Face
  p.ell(hx, hy + 6, 86, 94, skin, 10);
  p.ell(hx + 32, hy + 18, 46, 70, skinSh, 0);
  p.ell(hx, hy + 6, 86, 94, null, 10);

  // Silver-streaked bangs
  p.poly(
    [
      [hx - 90, hy - 35],
      [hx - 62, hy - 95],
      [hx + 20, hy - 102],
      [hx + 88, hy - 55],
      [hx + 68, hy - 22],
      [hx + 12, hy - 52],
      [hx - 48, hy - 28],
    ],
    "#5d6478",
    9
  );
  p.stroke([[hx - 30, hy - 78], [hx + 18, hy - 58]], 9, "#cfd6e3");

  const eyeMode =
    blink > 0.5 ? "blink" : expr === "defeated" ? "defeated" : expr === "sweating" ? "wide" : "half";
  const browTilt = expr === "defeated" ? -6 : expr === "sweating" ? -4 : 3;
  drawEyePair(p, hx, hy + 2, 34, eyeMode, browTilt);
  const mKind = expr === "talking" ? "talk" : expr === "defeated" || expr === "sweating" ? "frown" : "flat";
  drawMouth(p, hx, hy + 52, mouthOpen, mKind);

  if (sweat > 0) {
    drawSweatDrops(p, hx, hy, sweat);
  }
}

export interface SwatOpts {
  expr?: "baffled" | "talking" | "nervous";
  blink?: number;
  mouthOpen?: number;
}

/**
 * Tactical SWAT officer in dark navy helmet, raised visor, armored vest. Soles at y = 975.
 */
export function drawSwatOfficer(p: Pen, opts: SwatOpts = {}): void {
  const { expr = "baffled", blink = 0, mouthOpen = 0 } = opts;
  const cx = 300;
  const skin = "#f2c6a0";
  const navy = "#202a3c";
  const vest = "#151c28";

  p.ol = 10;

  // Boots & tactical pants (soles at y = 975)
  p.line([[cx - 42, 700], [cx - 44, 938]], navy, 46);
  p.line([[cx + 42, 700], [cx + 44, 938]], shade(navy, 0.85), 46);
  // Knee pads
  p.poly(rrectPts(cx - 64, 800, cx - 22, 845, 10), vest, 8);
  p.poly(rrectPts(cx + 22, 800, cx + 64, 845, 10), vest, 8);
  // Boots
  p.poly(rrectPts(cx - 72, 922, cx - 18, 975, 10), "#10141c", 9);
  p.poly(rrectPts(cx + 18, 922, cx + 72, 975, 10), "#10141c", 9);

  // Bulky armored torso
  p.poly(rrectPts(cx - 98, 435, cx + 98, 720, 32), navy, 10);
  p.poly(rrectPts(cx - 84, 455, cx + 84, 695, 22), vest, 9);
  // Tactical chest pouches + gold "SWAT" patch bar
  p.poly(rrectPts(cx - 46, 480, cx + 46, 514, 6), "#2e3c54", 6);
  p.stroke([[cx - 32, 497], [cx + 32, 497]], 9, "#f5c542");
  p.poly(rrectPts(cx - 66, 585, cx - 12, 650, 8), "#222c3e", 7);
  p.poly(rrectPts(cx + 12, 585, cx + 66, 650, 8), "#222c3e", 7);

  // Arms
  p.line([[cx - 92, 470], [cx - 126, 580], [cx - 100, 645]], navy, 36);
  p.dot(cx - 100, 648, 19, "#141922");
  p.line([[cx + 92, 470], [cx + 126, 580], [cx + 100, 645]], shade(navy, 0.85), 36);
  p.dot(cx + 100, 648, 19, "#141922");

  // Head + tactical helmet
  const hx = cx;
  const hy = 335;
  p.ell(hx, hy + 12, 84, 86, skin, 10);
  // Helmet dome
  p.poly(
    [
      [hx - 98, hy + 4],
      [hx - 92, hy - 78],
      [hx, hy - 110],
      [hx + 92, hy - 78],
      [hx + 98, hy + 4],
      [hx + 66, hy - 22],
      [hx - 66, hy - 22],
    ],
    navy,
    10
  );
  // Raised clear visor tint on forehead
  p.poly(rrectPts(hx - 74, hy - 58, hx + 74, hy - 18, 12), "rgba(130, 200, 255, 0.55)", 6);

  const eyeMode = blink > 0.5 ? "blink" : expr === "baffled" ? "wide" : "half";
  drawEyePair(p, hx, hy + 10, 34, eyeMode, -5);
  drawMouth(p, hx, hy + 56, mouthOpen, expr === "talking" ? "talk" : "frown");
}
