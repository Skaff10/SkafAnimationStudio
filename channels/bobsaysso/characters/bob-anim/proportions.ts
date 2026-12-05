import { SU } from "../../../../apps/renderer/src/studio";
import type { P2 } from "./types";

/**
 * Single source of truth for Bob's locked character proportions & palette.
 * Exact match to drawBob in channels/bobsaysso/characters/mainCast.ts so Bob
 * never drifts or deforms across animations.
 */
export const BOB_PROPORTIONS = {
  /** World meters per 600x1000 canvas design unit (0.00216 m/u). */
  SU,
  CANVAS_W: 600,
  CANVAS_H: 1000,
  CENTER_X: 300,
  /** Ground contact Y in design units (maps to world y = 0.000 m on Actor plane). */
  SOLE_Y: 975,
  /** Head semi-axes (wider, softer chubby cheeks matching mainCast.ts). */
  HEAD_A: 124,
  HEAD_B: 112,
  /** Chubby pear torso proportions. */
  TORSO_W: 0.96,
  TORSO_LEN: 1.12,
  LEGS_LEN: 1.36,
  EGG: 0.22,
  LIMB_W: 5.8,
  /** Seed for organic superellipse silhouette consistency. */
  SEED: 12,
  /** Fixed anatomical limb lengths in design units (strictly preserved by 2-bone IK). */
  get HEAD_W() {
    return 2 * this.HEAD_A; // 248
  },
  get HEAD_H() {
    return 2 * this.HEAD_B; // 224
  },
  get U() {
    return this.HEAD_W / 100; // 2.48
  },
  get STAND_TORSO_BOT() {
    return this.SOLE_Y - this.LEGS_LEN * this.HEAD_H; // 975 - 304.64 = 670.36
  },
  get STAND_HIP_Y() {
    return this.STAND_TORSO_BOT - 0.12 * this.HEAD_H; // 643.48
  },
  get STAND_CHIN_Y() {
    return this.STAND_TORSO_BOT - this.TORSO_LEN * this.HEAD_H; // 419.48
  },
  get STAND_SHOULDER_Y() {
    return this.STAND_CHIN_Y + 0.12 * this.HEAD_H; // 446.36
  },
  get THIGH_LEN() {
    return 162;
  },
  get SHIN_LEN() {
    return 161;
  },
  get UPPER_ARM_LEN() {
    return 98;
  },
  get FOREARM_LEN() {
    return 94;
  },
  /** Torso semi-width in front/side views. */
  get TORSO_A_FRONT() {
    return ((this.TORSO_W / 2) * this.HEAD_W) / 1.06; // ~112.3
  },
  get TORSO_A_SIDE() {
    return 0.34 * this.HEAD_W; // ~84.3 (chubby belly depth in profile)
  },
  get TORSO_B() {
    return 0.5 * (this.STAND_TORSO_BOT - (this.STAND_CHIN_Y - 0.22 * this.HEAD_H)); // ~150.1
  },
} as const;

export const BOB_COLORS = {
  skin: "#FDEBD8",
  skinShade: [0.95, 0.84, 0.82] as [number, number, number],
  blush: "#F3A89C",
  stubble: "#6B4F3F",
  hair: "#4E3324",
  hairHighlight: "#6B4835",
  hoodie: "#3B6E8C",
  hoodieInside: "#2A5169",
  undershirt: "#F6EFE2",
  stripe: "#B83A2D",
  pants: "#283548",
  shoe: "#B83A2D",
  sole: "#F8FAFC",
  mouthDark: "#5A1E28",
  tongue: "#E86E78",
  white: "#FFFFFF",
  tear: "#7DD3FC",
} as const;

export const metersToUnits = (meters: number, scale = 1): number =>
  meters / (BOB_PROPORTIONS.SU * scale);

export const unitsToMeters = (units: number, scale = 1): number =>
  units * BOB_PROPORTIONS.SU * scale;

/** Convert a 3D world Y height (relative to floorY) into exact canvas Y. */
export const worldYToCanvasY = (worldY: number, floorY = 0, scale = 1): number =>
  BOB_PROPORTIONS.SOLE_Y - metersToUnits(worldY - floorY, scale);

/** Convert a canvas Y coordinate back into 3D height above floorY in meters. */
export const canvasYToWorldY = (canvasY: number, floorY = 0, scale = 1): number =>
  floorY + unitsToMeters(BOB_PROPORTIONS.SOLE_Y - canvasY, scale);

/** Compute shoulder root position in canvas coordinates for a given side (-1 left, +1 right). */
export function getShoulderRoot(
  view: "front" | "threeQuarter" | "side" | "back",
  sideSign: -1 | 1,
  pelvisOffset: P2,
  facing = 0
): P2 {
  const P = BOB_PROPORTIONS;
  const u = P.U;
  const tcx =
    P.CENTER_X +
    pelvisOffset[0] +
    (view === "side" ? 2 * u : view === "threeQuarter" ? 6 * u * (facing || 1) : 3 * u * facing);
  const ta =
    view === "side"
      ? P.TORSO_A_SIDE
      : view === "threeQuarter"
        ? P.TORSO_A_FRONT * 0.9
        : P.TORSO_A_FRONT;
  const sy = P.STAND_SHOULDER_Y + pelvisOffset[1];
  if (view === "side") {
    return [tcx + sideSign * 6 * u, sy];
  }
  return [tcx + sideSign * 0.84 * ta, sy];
}

/** Compute hip joint root position in canvas coordinates for a given side (-1 left, +1 right). */
export function getHipRoot(
  view: "front" | "threeQuarter" | "side" | "back",
  sideSign: -1 | 1,
  pelvisOffset: P2
): P2 {
  const P = BOB_PROPORTIONS;
  const u = P.U;
  const hy = P.STAND_HIP_Y + pelvisOffset[1];
  if (view === "side") {
    return [P.CENTER_X + pelvisOffset[0] + sideSign * 4 * u, hy];
  }
  const spread = view === "threeQuarter" ? 11 * u : 14 * u;
  return [P.CENTER_X + pelvisOffset[0] + sideSign * spread, hy];
}
