import { BOB_PROPORTIONS } from "./proportions";
import { computeSeatedPelvisOffsetY } from "./ik";
import { DEFAULT_FACE_POSE } from "./expressions";
import type {
  BobSkeletonPose,
  BobView,
  FurnitureDimensions,
  FurnitureType,
  P2,
  SittingClipId,
} from "./types";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Calibrated real-world 3D furniture presets in meters. */
export const FURNITURE_PRESETS: Record<FurnitureType, FurnitureDimensions> = {
  chair: {
    seatHeight: 0.48,
    seatDepth: 0.44,
    seatWidth: 0.46,
    backrestHeight: 0.96,
    cushionSink: 0,
  },
  dining_chair: {
    seatHeight: 0.50,
    seatDepth: 0.42,
    seatWidth: 0.45,
    backrestHeight: 1.04,
    cushionSink: 0.01,
  },
  sofa: {
    seatHeight: 0.45,
    seatDepth: 0.62,
    seatWidth: 1.45,
    backrestHeight: 0.92,
    cushionSink: 0.055,
    armrestHeight: 0.66,
  },
  bed: {
    seatHeight: 0.56,
    seatDepth: 0.90,
    seatWidth: 1.35,
    backrestHeight: 1.05,
    cushionSink: 0.05,
  },
  floor: {
    seatHeight: 0.0,
    seatDepth: 0.50,
    seatWidth: 0.80,
    cushionSink: 0.0,
  },
};

export interface SittingEvalOpts {
  furnitureType?: FurnitureType;
  view?: BobView;
  mirror?: boolean;
  scale?: number;
  durationSec?: number;
}

function inferFurnitureType(clip: SittingClipId, furniture: FurnitureDimensions, explicit?: FurnitureType): FurnitureType {
  if (explicit) return explicit;
  if (clip === "sit_dining_chair") return "dining_chair";
  if (clip === "sit_sofa") return "sofa";
  if (clip === "sit_bed") return "bed";
  if (clip === "sit_floor") return "floor";
  if (furniture.seatHeight <= 0.06) return "floor";
  return "chair";
}

/**
 * Computes natural 2D perspective foreshortening for front-facing seated legs
 * so knees flare softly outward instead of bowing into wide loops.
 */
function frontSeatedForeshorten(pelvisY: number): number {
  const P = BOB_PROPORTIONS;
  const hipY = P.STAND_HIP_Y + pelvisY;
  const floorY = P.SOLE_Y - 4 * P.U;
  const dy = Math.max(40, floorY - hipY);
  const fullLen = P.THIGH_LEN + P.SHIN_LEN;
  // Slightly longer than vertical drop (+4%) so knees bend subtly and naturally outward
  return Math.max(0.54, Math.min(1.0, (dy * 1.04) / fullLen));
}

/**
 * Evaluates all 11 Bob sitting templates and complete stand <-> sit transitions
 * for chair, dining chair, sofa, bed, and floor in BOTH side and front/3-4 views.
 */
export function evaluateSitting(
  clip: SittingClipId,
  furniture: FurnitureDimensions,
  tSec: number,
  opts: SittingEvalOpts = {}
): BobSkeletonPose {
  const P = BOB_PROPORTIONS;
  const u = P.U;
  const floorY = P.SOLE_Y - 4 * u;
  const view: BobView = opts.view ?? "side";
  const mirror = opts.mirror ?? false;
  const scale = opts.scale ?? 1;
  const dur = Math.max(0.25, opts.durationSec ?? 0.9);
  const side = view === "side";
  const fType = inferFurnitureType(clip, furniture, opts.furnitureType);
  const isFloor = fType === "floor";

  const seatPelvisY = computeSeatedPelvisOffsetY(furniture, scale);
  const breath = 0.5 + 0.5 * Math.sin(tSec * 2.0);

  // ---- Complete Stand <-> Sit Transitions (side AND front views for all 5 furniture types) ----
  if (
    clip === "stand_to_sit" ||
    clip === "sit_to_stand" ||
    clip === "stand_to_sit_chair" ||
    clip === "sit_to_stand_chair"
  ) {
    const isStandingUp = clip === "sit_to_stand" || clip === "sit_to_stand_chair";
    const raw = clamp01(tSec / dur);
    const s = isStandingUp ? 1 - smooth(raw) : smooth(raw);

    const leanPeak = isFloor ? (isStandingUp ? 26 : 22) : isStandingUp ? 18 : 14;
    const leanBump = side ? Math.sin(raw * Math.PI) * leanPeak : 0;
    const frontNod = !side ? Math.sin(raw * Math.PI) * (isFloor ? 12 : 8) : 0;
    const cushionExtra = (furniture.cushionSink ?? 0) > 0.02 ? 0.04 : 0;
    const squashBump = isStandingUp
      ? raw < 0.3
        ? Math.sin((raw / 0.3) * Math.PI) * (0.07 + cushionExtra)
        : 0
      : raw > 0.72
        ? Math.sin(((raw - 0.72) / 0.28) * Math.PI) * (0.08 + cushionExtra)
        : 0;

    const restLean = fType === "sofa" ? -8 : fType === "dining_chair" ? 1 : fType === "bed" ? 4 : fType === "floor" ? 5 : -3.5;
    const pelvisX = side ? lerp(isFloor ? 95 : 108, isFloor ? -24 : -10, s) : 0;
    const pelvisY = lerp(0, seatPelvisY, s) + breath * 1.8 * s;
    const sy = P.STAND_SHOULDER_Y + pelvisY;

    const footLX = side
      ? isFloor
        ? lerp(300 + 95, 300 + 185, s)
        : 300 + 108
      : isFloor
        ? lerp(300 - 44, 300 + 48, s)
        : 300 - lerp(44, 52, s);
    const footRX = side
      ? isFloor
        ? lerp(300 + 110, 300 + 205, s)
        : 300 + 124
      : isFloor
        ? lerp(300 + 44, 300 - 48, s)
        : 300 + lerp(44, 52, s);

    const fsFront = !side ? (isFloor ? lerp(1.0, 0.54, s) : lerp(1.0, frontSeatedForeshorten(seatPelvisY), s)) : 1;
    const frontLegsOnTop = !side && isFloor && s > 0.6;

    const handReachDown = isFloor ? Math.sin(raw * Math.PI) * 34 : 0;
    const handLX = side ? lerp(300 + pelvisX - 10, isFloor ? 300 + 78 : 300 + 82, s) : 300 - lerp(134, 96, s);
    const handRX = side ? lerp(300 + pelvisX + 16, isFloor ? 300 + 96 : 300 + 96, s) : 300 + lerp(134, 96, s);
    const handY = lerp(sy + 184, isFloor ? sy + 150 : sy + 162, s) + handReachDown + breath * 2.2;

    return {
      view,
      mirror,
      facing: side ? 1 : view === "threeQuarter" ? 1 : 0,
      pelvisOffset: [pelvisX, pelvisY],
      torsoLean: (side ? lerp(0, restLean, s) : 0) + leanBump,
      squash: squashBump + (!side ? Math.sin(raw * Math.PI) * 0.04 : 0) + breath * 0.01,
      breath,
      legL: {
        foot: [footLX, floorY],
        kneeBendDir: side ? -1 : frontLegsOnTop ? -1 : 1,
        grounded: true,
        footAngleDeg: 0,
        front: frontLegsOnTop,
        foreshorten: fsFront,
      },
      legR: {
        foot: [footRX, floorY],
        kneeBendDir: side ? -1 : frontLegsOnTop ? 1 : -1,
        grounded: true,
        footAngleDeg: 0,
        front: frontLegsOnTop,
        foreshorten: fsFront,
      },
      armL: { hand: [handLX, handY], bendDir: 1, front: !side && s > 0.5, handShape: "relaxed" },
      armR: { hand: [handRX, handY], bendDir: side ? 1 : -1, front: true, handShape: "relaxed" },
      face: { ...DEFAULT_FACE_POSE, headTilt: -leanBump * 0.32, headNod: frontNod },
    };
  }

  // ---- Floor Sitting (side knees-up OR front/3-4 cross-legged) ----
  if (clip === "sit_floor" || isFloor) {
    const pelvisX = side ? -24 : 0;
    const pelvisY = seatPelvisY + breath * 1.6;
    const sy = P.STAND_SHOULDER_Y + pelvisY;

    if (side) {
      return {
        view: "side",
        mirror,
        facing: 1,
        pelvisOffset: [pelvisX, pelvisY],
        torsoLean: 4 + Math.sin(tSec * 1.2) * 1.2,
        squash: 0.03 + breath * 0.012,
        breath,
        legL: { foot: [300 + 182, floorY], kneeBendDir: -1, grounded: true, footAngleDeg: 0 },
        legR: { foot: [300 + 206, floorY], kneeBendDir: -1, grounded: true, footAngleDeg: 0 },
        armL: { hand: [300 + 78, sy + 128 + breath * 2], bendDir: 1, front: false, handShape: "relaxed" },
        armR: { hand: [300 + 104, sy + 122 + breath * 2], bendDir: 1, front: true, handShape: "relaxed" },
        face: { ...DEFAULT_FACE_POSE, headTilt: Math.sin(tSec * 1.1) * 1.5 },
      };
    }

    return {
      view,
      mirror,
      facing: view === "threeQuarter" ? 1 : 0,
      pelvisOffset: [0, pelvisY],
      torsoLean: Math.sin(tSec * 1.1) * 1.2,
      squash: 0.03 + breath * 0.012,
      breath,
      legL: { foot: [300 + 48, floorY], kneeBendDir: -1, grounded: true, footAngleDeg: -10, front: true, foreshorten: 0.54 },
      legR: { foot: [300 - 48, floorY], kneeBendDir: 1, grounded: true, footAngleDeg: 10, front: true, foreshorten: 0.54 },
      armL: { hand: [300 - 102, sy + 152 + breath * 2], bendDir: 1, front: true, handShape: "relaxed" },
      armR: { hand: [300 + 102, sy + 152 + breath * 2], bendDir: -1, front: true, handShape: "relaxed" },
      face: { ...DEFAULT_FACE_POSE, headTilt: Math.sin(tSec * 1.1) * 1.5 },
    };
  }

  // ---- Seated Base Parameters per Furniture Type (Side AND Front) ----
  let pelvisX = side ? -10 : 0;
  let pelvisY = seatPelvisY + breath * 1.8;
  let torsoLean = side ? -3.5 : 0;
  let squash = 0.012 + breath * 0.01;
  let footL: P2 = side ? [300 + 108, floorY] : [300 - 50, floorY];
  let footR: P2 = side ? [300 + 124, floorY] : [300 + 50, floorY];
  let groundedL = true;
  let groundedR = true;
  let footAngleL = 0;
  let footAngleR = 0;
  let frontLegR = false;
  let kneeBendR: -1 | 1 = side ? -1 : -1;
  let fsL = side ? 1 : frontSeatedForeshorten(pelvisY);
  let fsR = side ? 1 : frontSeatedForeshorten(pelvisY);
  let handL: P2 = side
    ? [300 + 82, P.STAND_SHOULDER_Y + pelvisY + 162]
    : [300 - 88, P.STAND_SHOULDER_Y + pelvisY + 158];
  let handR: P2 = side
    ? [300 + 96, P.STAND_SHOULDER_Y + pelvisY + 162]
    : [300 + 88, P.STAND_SHOULDER_Y + pelvisY + 158];
  let armLFront = !side;
  let armRFront = true;
  let headTilt = Math.sin(tSec * 1.3) * 1.0;
  let headNod = 0;

  if (clip === "sit_dining_chair" || fType === "dining_chair") {
    pelvisX = side ? -6 : 0;
    torsoLean = side ? 1.5 : 0;
    footL = side ? [300 + 100, floorY] : [300 - 44, floorY];
    footR = side ? [300 + 114, floorY] : [300 + 44, floorY];
    if (!side) {
      handL = [300 - 78, P.STAND_SHOULDER_Y + pelvisY + 156];
      handR = [300 + 78, P.STAND_SHOULDER_Y + pelvisY + 156];
    }
  } else if (clip === "sit_sofa" || fType === "sofa") {
    pelvisX = side ? -18 : 0;
    torsoLean = side ? -8.5 : 0;
    squash = 0.032 + breath * 0.012;
    footL = side ? [300 + 122, floorY] : [300 - 72, floorY];
    footR = side ? [300 + 144, floorY] : [300 + 72, floorY];
    if (!side) {
      fsL = 0.78;
      fsR = 0.78;
    }
    handL = side
      ? [300 + 66, P.STAND_SHOULDER_Y + pelvisY + 158]
      : [300 - 146, P.STAND_SHOULDER_Y + pelvisY + 124]; // Resting comfortably outward on sofa cushions/armrests!
    handR = side
      ? [300 + 84, P.STAND_SHOULDER_Y + pelvisY + 158]
      : [300 + 146, P.STAND_SHOULDER_Y + pelvisY + 124];
    if (!side) headNod = -3;
  } else if (clip === "sit_bed" || fType === "bed") {
    pelvisX = side ? 4 : 0;
    torsoLean = side ? 4.5 : 0;
    squash = 0.025 + breath * 0.01;
    footL = side ? [300 + 104, floorY] : [300 - 54, floorY];
    footR = side ? [300 + 120, floorY] : [300 + 54, floorY];
    handL = side
      ? [300 + 28, P.STAND_SHOULDER_Y + pelvisY + 178]
      : [300 - 122, P.STAND_SHOULDER_Y + pelvisY + 168]; // Hands resting on mattress edge beside hips!
    handR = side
      ? [300 + 48, P.STAND_SHOULDER_Y + pelvisY + 178]
      : [300 + 122, P.STAND_SHOULDER_Y + pelvisY + 168];
  }

  // ---- Seated Posture & Behavior Modifiers (Both Side AND Front!) ----
  const sy = P.STAND_SHOULDER_Y + pelvisY;

  if (clip === "sit_lean_back") {
    pelvisX = side ? -18 : 0;
    torsoLean = side ? -14.5 : 0;
    squash = (side ? 0.028 : 0.042) + breath * 0.012;
    footL = side ? [300 + 142, floorY] : [300 - 68, floorY];
    footR = side ? [300 + 162, floorY] : [300 + 68, floorY];
    if (side) {
      handL = [300 + 36, sy + 145];
      handR = [300 + 54, sy + 145];
      headTilt = 5.5 + Math.sin(tSec * 1.1) * 1.2;
    } else {
      // Front-view relaxed lean-back: hands casually behind head or resting wide, chin slightly up!
      handL = [300 - 118, sy - 64];
      handR = [300 + 118, sy - 64];
      armLFront = false;
      armRFront = false;
      headNod = -7;
      headTilt = Math.sin(tSec * 1.1) * 2.0;
    }
  } else if (clip === "sit_lean_forward") {
    pelvisX = side ? 4 : 0;
    torsoLean = side ? 16.5 : 0;
    squash = (side ? 0.02 : 0.05) + breath * 0.01;
    footL = side ? [300 + 96, floorY] : [300 - 58, floorY];
    footR = side ? [300 + 112, floorY] : [300 + 58, floorY];
    if (side) {
      handL = [300 + 124, sy + 150];
      handR = [300 + 140, sy + 146];
      headTilt = -8.5 + Math.sin(tSec * 1.6) * 1.2;
    } else {
      // Front-view engaged forward lean: hands clasped together forward on knees, head dipped forward
      handL = [300 - 22, sy + 152];
      handR = [300 + 22, sy + 152];
      armLFront = true;
      armRFront = true;
      headNod = 11;
      headTilt = Math.sin(tSec * 1.5) * 1.6;
    }
  } else if (clip === "sit_cross_legs") {
    const bobFoot = Math.sin(tSec * 3.2) * 5;
    if (side) {
      footL = [300 + 112, floorY];
      footR = [300 + 168, floorY - 62 + bobFoot];
      groundedL = true;
      groundedR = false;
      footAngleR = 18 + bobFoot * 0.8;
      handL = [300 + 78, sy + 148];
      handR = [300 + 104, sy + 140];
    } else {
      // Front-view crossed legs: left foot planted firmly, right leg crosses cleanly across knee with dangling sneaker!
      footL = [300 - 38, floorY];
      footR = [300 - 76, floorY - 52 + bobFoot];
      groundedL = true;
      groundedR = false;
      frontLegR = true;
      kneeBendR = -1;
      fsR = 0.72;
      footAngleR = -18 + bobFoot * 0.7;
      handL = [300 - 76, sy + 144];
      handR = [300 + 62, sy + 140];
    }
  } else if (clip === "sit_fidget") {
    const shift = Math.sin(tSec * 2.6);
    const tap = Math.max(0, Math.sin(tSec * 7.5)) * 14;
    pelvisX += shift * (side ? 10 : 12);
    torsoLean += shift * 4.5;
    footR = [footR[0], floorY - tap * 0.5];
    footAngleR = -tap * 1.1;
    handL = [handL[0] + shift * 10, handL[1] - Math.abs(shift) * 10];
    handR = [handR[0] - shift * 10, handR[1] - Math.abs(shift) * 8];
    headTilt = shift * 4.5;
  } else if (clip === "sit_get_comfortable") {
    const durC = Math.max(0.5, opts.durationSec ?? 1.2);
    const uC = clamp01(tSec / durC);
    const wiggle = uC < 0.6 ? Math.sin((uC / 0.6) * Math.PI * 3) : 0;
    const settle = smooth(clamp01((uC - 0.45) / 0.55));
    pelvisX = side ? lerp(4, -20, settle) + wiggle * 6 : wiggle * 11;
    pelvisY = seatPelvisY + settle * 5 + Math.abs(wiggle) * 4;
    torsoLean = side ? lerp(4, -11, settle) + wiggle * 3.5 : wiggle * 3.8;
    squash = 0.015 + settle * 0.036 + Math.abs(wiggle) * 0.022;
    footL = side ? [lerp(300 + 106, 300 + 132, settle), floorY] : [300 - lerp(46, 62, settle), floorY];
    footR = side ? [lerp(300 + 122, 300 + 150, settle), floorY] : [300 + lerp(46, 62, settle), floorY];
    handL = side
      ? [300 + 68 + wiggle * 8, sy + 152]
      : [300 - lerp(92, 138, settle) + wiggle * 8, sy + lerp(160, 128, settle)];
    handR = side
      ? [300 + 84 - wiggle * 8, sy + 152]
      : [300 + lerp(92, 138, settle) - wiggle * 8, sy + lerp(160, 128, settle)];
    headTilt = lerp(-2, 4.5, settle) + wiggle * 2.6;
    if (!side) headNod = lerp(2, -4, settle);
  }

  return {
    view,
    mirror,
    facing: side ? 1 : view === "threeQuarter" ? 1 : 0,
    pelvisOffset: [pelvisX, pelvisY],
    torsoLean,
    squash,
    breath,
    legL: {
      foot: footL,
      kneeBendDir: side ? -1 : 1,
      grounded: groundedL,
      footAngleDeg: footAngleL,
      foreshorten: fsL,
    },
    legR: {
      foot: footR,
      kneeBendDir: kneeBendR,
      grounded: groundedR,
      footAngleDeg: footAngleR,
      front: frontLegR,
      foreshorten: fsR,
    },
    armL: { hand: handL, bendDir: 1, front: armLFront, handShape: "relaxed" },
    armR: { hand: handR, bendDir: side ? 1 : -1, front: armRFront, handShape: "relaxed" },
    face: {
      ...DEFAULT_FACE_POSE,
      headTilt,
      headNod,
    },
  };
}
