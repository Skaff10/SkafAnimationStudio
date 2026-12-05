// Reusable 2D Cast for Bob Says So Episode 008 ("Shared White Door Dream").
// Built in 600 x 1000 design space (soles at y = 975 -> 1.72 m tall at Actor scale = 1.0)
// using bridge/toon.ts Pen + #241726 plum ink.
import { Pen, INK, SKIN, mul } from "../../../apps/renderer/src/videos/bridge/toon";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_DARK = "#5a1e28";
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.66, 0.68, 0.78];

export type DreamerPose = "gaze" | "step_back" | "approach" | "flee";
export type ReactorProp = "phone" | "sketch" | "note_open_door" | "none";
export type ReactorMood = "confused" | "disbelief" | "terrified";

const PALETTES = [
  { skin: SKIN, hair: "#1e293b", coat: "#3b82f6", pants: "#1e293b" },
  { skin: "#d99b78", hair: "#3f2214", coat: "#10b981", pants: "#334155" },
  { skin: "#8d5524", hair: "#0f172a", coat: "#f59e0b", pants: "#1f2937" },
  { skin: "#f4c2a3", hair: "#94a3b8", coat: "#6366f1", pants: "#334155" },
];

const drawSimpleHead = (
  p: Pen,
  cx: number,
  cy: number,
  skin: string,
  hair: string,
  mood: "sleeping" | "neutral" | "shocked" | "terrified",
  blink = 0
) => {
  p.ell(cx, cy, 82, 92, skin, 6);
  // Hair cap
  p.poly(
    [
      [cx - 84, cy - 10],
      [cx - 72, cy - 84],
      [cx, cy - 104],
      [cx + 76, cy - 82],
      [cx + 84, cy - 12],
      [cx + 42, cy - 42],
      [cx - 42, cy - 42],
    ],
    hair,
    6
  );

  // Eyes
  if (mood === "sleeping" || blink > 0.5) {
    p.stroke([[cx - 46, cy - 4], [cx - 16, cy - 4]], 6, INK);
    p.stroke([[cx + 16, cy - 4], [cx + 46, cy - 4]], 6, INK);
  } else {
    const ry = mood === "terrified" ? 18 : 14;
    p.ell(cx - 30, cy - 6, 15, ry, WHITE, 5);
    p.ell(cx + 30, cy - 6, 15, ry, WHITE, 5);
    p.dot(cx - 28, cy - 6, mood === "terrified" ? 5.5 : 7, INK);
    p.dot(cx + 32, cy - 6, mood === "terrified" ? 5.5 : 7, INK);
    // Brows
    if (mood === "terrified" || mood === "shocked") {
      p.stroke([[cx - 48, cy - 34], [cx - 14, cy - 26]], 6, INK);
      p.stroke([[cx + 14, cy - 26], [cx + 48, cy - 34]], 6, INK);
    } else {
      p.stroke([[cx - 46, cy - 24], [cx - 14, cy - 24]], 5, INK);
      p.stroke([[cx + 14, cy - 24], [cx + 46, cy - 24]], 5, INK);
    }
  }

  // Mouth
  if (mood === "sleeping") {
    p.stroke([[cx - 14, cy + 40], [cx + 14, cy + 40]], 5, INK);
  } else if (mood === "terrified") {
    p.ell(cx, cy + 46, 22, 24, MOUTH_DARK, 5);
  } else if (mood === "shocked") {
    p.ell(cx, cy + 44, 14, 16, MOUTH_DARK, 5);
  } else {
    p.stroke([[cx - 18, cy + 42], [cx + 16, cy + 40]], 5, INK);
  }
};

export interface SleeperOpts {
  variant?: number;
  state?: "sleeping" | "waking_terrified";
  breath?: number;
}

export function drawSleeper(p: Pen, opts: SleeperOpts = {}) {
  const pal = PALETTES[(opts.variant ?? 0) % PALETTES.length];
  const state = opts.state ?? "sleeping";
  const b = (opts.breath ?? 0) * 6;

  // Bed / blanket silhouette in lower half
  p.poly(
    [
      [70, 560 + b],
      [530, 560 + b],
      [555, 965],
      [45, 965],
    ],
    pal.coat,
    6
  );
  // Pillow
  p.ell(300, 480, 170, 72, "#e2e8f0", 6);
  // Torso / shoulders
  p.poly(
    [
      [180, 440 + b],
      [420, 440 + b],
      [460, 590 + b],
      [140, 590 + b],
    ],
    mul(pal.coat, SH_CLOTH),
    6
  );
  drawSimpleHead(p, 300, 340 + b, pal.skin, pal.hair, state === "sleeping" ? "sleeping" : "terrified");

  if (state === "waking_terrified") {
    // Shock lines around head
    p.stroke([[145, 250], [105, 220]], 6, "#fde047");
    p.stroke([[135, 310], [90, 305]], 6, "#fde047");
    p.stroke([[455, 250], [495, 220]], 6, "#fde047");
    p.stroke([[465, 310], [510, 305]], 6, "#fde047");
  }
}

export interface DreamerOpts {
  variant?: number;
  pose?: DreamerPose;
  blink?: number;
  breath?: number;
}

export function drawDreamer(p: Pen, opts: DreamerOpts = {}) {
  const pal = PALETTES[(opts.variant ?? 0) % PALETTES.length];
  const pose = opts.pose ?? "gaze";
  const b = (opts.breath ?? 0) * 4;
  const lean = pose === "step_back" ? -18 : pose === "approach" ? 16 : pose === "flee" ? -28 : 0;

  // Legs
  p.poly(
    [
      [230, 620],
      [285, 620],
      [275 + (pose === "flee" ? -25 : 0), 965],
      [215 + (pose === "flee" ? -25 : 0), 965],
    ],
    pal.pants,
    6
  );
  p.poly(
    [
      [315, 620],
      [370, 620],
      [385 + (pose === "flee" ? 25 : 0), 965],
      [325 + (pose === "flee" ? 25 : 0), 965],
    ],
    pal.pants,
    6
  );

  // Shoes
  p.ell(245 + (pose === "flee" ? -25 : 0), 968, 38, 16, INK, 4);
  p.ell(355 + (pose === "flee" ? 25 : 0), 968, 38, 16, INK, 4);

  // Torso
  p.poly(
    [
      [205 + lean, 355 + b],
      [395 + lean, 355 + b],
      [380, 635],
      [220, 635],
    ],
    pal.coat,
    6
  );

  // Arms
  if (pose === "step_back") {
    p.stroke([[205 + lean, 380 + b], [140, 440], [165, 360]], 26, pal.coat);
    p.stroke([[395 + lean, 380 + b], [460, 440], [435, 360]], 26, pal.coat);
    p.dot(165, 360, 20, mul(pal.skin, SH_SKIN));
    p.dot(435, 360, 20, mul(pal.skin, SH_SKIN));
  } else {
    p.stroke([[205 + lean, 380 + b], [175 + lean, 575]], 26, pal.coat);
    p.stroke([[395 + lean, 380 + b], [425 + lean, 575]], 26, pal.coat);
    p.dot(175 + lean, 580, 18, mul(pal.skin, SH_SKIN));
    p.dot(425 + lean, 580, 18, mul(pal.skin, SH_SKIN));
  }

  const mood = pose === "step_back" || pose === "flee" ? "terrified" : pose === "approach" ? "shocked" : "neutral";
  p.poly([[274 + lean, 310 + b], [326 + lean, 310 + b], [330 + lean, 365 + b], [270 + lean, 365 + b]], mul(pal.skin, SH_SKIN), 5);
  drawSimpleHead(p, 300 + lean, 240 + b, pal.skin, pal.hair, mood, opts.blink ?? 0);
}

export interface PhoneReactorOpts {
  variant?: number;
  prop?: ReactorProp;
  mood?: ReactorMood;
  blink?: number;
  breath?: number;
}

export function drawPhoneReactor(p: Pen, opts: PhoneReactorOpts = {}) {
  const pal = PALETTES[(opts.variant ?? 1) % PALETTES.length];
  const prop = opts.prop ?? "phone";
  const mood = opts.mood ?? "confused";
  const b = (opts.breath ?? 0) * 4;

  // Legs
  p.poly([[225, 625], [285, 625], [275, 965], [215, 965]], pal.pants, 6);
  p.poly([[315, 625], [375, 625], [385, 965], [325, 965]], pal.pants, 6);
  p.ell(245, 968, 38, 16, INK, 4);
  p.ell(355, 968, 38, 16, INK, 4);

  // Torso
  p.poly([[200, 355 + b], [400, 355 + b], [385, 635], [215, 635]], pal.coat, 6);

  // Left arm resting
  p.stroke([[205, 385 + b], [175, 560]], 26, pal.coat);
  p.dot(175, 565, 18, mul(pal.skin, SH_SKIN));

  // Right arm holding phone / sketch / note
  p.stroke([[395, 385 + b], [440, 495], [400, 430]], 26, pal.coat);
  p.dot(400, 430, 18, pal.skin);

  if (prop === "phone") {
    p.poly([[365, 345], [435, 345], [435, 455], [365, 455]], "#0f172a", 5);
    p.poly([[373, 357], [427, 357], [427, 443], [373, 443]], "#1e293b", 2);
    // Tiny white door icon on phone screen
    p.poly([[392, 376], [408, 376], [408, 418], [392, 418]], WHITE, 2);
  } else if (prop === "sketch") {
    p.poly([[350, 340], [455, 340], [455, 465], [350, 465]], "#f8fafc", 5);
    // Hand-drawn white door outline on paper
    p.stroke([[388, 365], [418, 365], [418, 435], [388, 435], [388, 365]], 4, INK);
  } else if (prop === "note_open_door") {
    p.poly([[340, 345], [470, 345], [470, 455], [340, 455]], "#fef9c3", 5);
    p.stroke([[358, 378], [452, 378]], 5, "#dc2626");
    p.stroke([[358, 405], [440, 405]], 5, "#dc2626");
    p.stroke([[358, 430], [425, 430]], 5, "#dc2626");
  }

  const headMood = mood === "terrified" ? "terrified" : mood === "disbelief" ? "shocked" : "neutral";
  p.poly([[274, 308 + b], [326, 308 + b], [330, 365 + b], [270, 365 + b]], mul(pal.skin, SH_SKIN), 5);
  drawSimpleHead(p, 300, 238 + b, pal.skin, pal.hair, headMood, opts.blink ?? 0);
}
