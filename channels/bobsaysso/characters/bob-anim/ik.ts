import { BOB_PROPORTIONS, worldYToCanvasY } from "./proportions";
import type { BobSkeletonPose, FurnitureDimensions, P2 } from "./types";

/**
 * Exact analytic 2-bone IK solver in 2D canvas space.
 * Strictly preserves segment lengths (len1, len2) — never stretches or deforms Bob.
 */
export function solveTwoBoneIK(
  root: P2,
  target: P2,
  len1: number,
  len2: number,
  bendDir: -1 | 1 = 1
): { mid: P2; end: P2 } {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const rawDist = Math.hypot(dx, dy);
  const minD = Math.abs(len1 - len2) + 1e-3;
  const maxD = (len1 + len2) * 0.996;
  const dist = Math.max(minD, Math.min(maxD, rawDist || minD));

  const ux = rawDist > 1e-5 ? dx / rawDist : 0;
  const uy = rawDist > 1e-5 ? dy / rawDist : 1;

  // Law of cosines for angle at root between target vector and upper bone
  const cosA = Math.max(-1, Math.min(1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Perpendicular vector rotated by bendDir
  const px = -uy * bendDir;
  const py = ux * bendDir;

  const mid: P2 = [
    root[0] + (ux * cosA + px * sinA) * len1,
    root[1] + (uy * cosA + py * sinA) * len1,
  ];
  const end: P2 = [root[0] + ux * dist, root[1] + uy * dist];
  return { mid, end };
}

/** Prevents a foot target from ever sinking below the floor contact line (SOLE_Y). */
export function clampFootToFloor(foot: P2, floorCanvasY = BOB_PROPORTIONS.SOLE_Y - 4 * BOB_PROPORTIONS.U): P2 {
  return [foot[0], Math.min(foot[1], floorCanvasY)];
}

/**
 * Computes the exact canvas Y for Bob's torso bottom (seat contact) given real-world
 * 3D furniture dimensions in meters. Ensures zero sinking and zero floating.
 */
export function computeSeatedTorsoBotY(furniture: FurnitureDimensions, scale = 1): number {
  const effectiveSeatH = Math.max(0, furniture.seatHeight - (furniture.cushionSink ?? 0));
  // Slight 0.012m upward clearance so Bob's plum bottom outline sits cleanly ON the seat or floor
  return worldYToCanvasY(effectiveSeatH + 0.012, 0, scale);
}

/**
 * Computes the pelvisOffset[1] delta needed to place Bob's bottom cleanly on the seat.
 */
export function computeSeatedPelvisOffsetY(furniture: FurnitureDimensions, scale = 1): number {
  const seatBotY = computeSeatedTorsoBotY(furniture, scale);
  return seatBotY - BOB_PROPORTIONS.STAND_TORSO_BOT;
}

/**
 * Layer 4 contact & anti-clipping constraint enforcement pass.
 * Clamps grounded feet to floor and ensures seated pelvis never drops below chair seat.
 */
export function enforcePoseConstraints(
  pose: BobSkeletonPose,
  opts: { floorCanvasY?: number; furniture?: FurnitureDimensions; scale?: number } = {}
): BobSkeletonPose {
  const floorY = opts.floorCanvasY ?? BOB_PROPORTIONS.SOLE_Y - 4 * BOB_PROPORTIONS.U;

  const legL = pose.legL.grounded
    ? { ...pose.legL, foot: clampFootToFloor(pose.legL.foot, floorY) }
    : pose.legL;
  const legR = pose.legR.grounded
    ? { ...pose.legR, foot: clampFootToFloor(pose.legR.foot, floorY) }
    : pose.legR;

  let pelvisOffset: P2 = [pose.pelvisOffset[0], pose.pelvisOffset[1]];
  if (opts.furniture) {
    const maxSeatPelvisY = computeSeatedPelvisOffsetY(opts.furniture, opts.scale ?? 1);
    if (pelvisOffset[1] > maxSeatPelvisY) {
      pelvisOffset = [pelvisOffset[0], maxSeatPelvisY];
    }
  }

  return {
    ...pose,
    pelvisOffset,
    legL,
    legR,
  };
}
