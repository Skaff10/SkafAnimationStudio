import { BOB_PROPORTIONS, unitsToMeters } from "./proportions";
import { DEFAULT_FACE_POSE } from "./expressions";
import type { BobSkeletonPose, BobView, HandShape, LocomotionClipId, P2, V3 } from "./types";

const TWO_PI = Math.PI * 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface LocomotionEval {
  pose: BobSkeletonPose;
  /** Exact stride-matched root displacement in world meters [dx, dy, dz] from clip start. */
  rootOffset: V3;
}

export interface LocomotionEvalOpts {
  speed?: number;
  view?: BobView;
  mirror?: boolean;
  scale?: number;
  durationSec?: number;
  direction?: "right" | "left";
  fromBack?: boolean;
}

interface SideGaitParams {
  cycleSec: number;
  strideHalf: number;
  stanceFrac: number;
  liftH: number;
  bobAmp: number;
  bobBase: number;
  leanDeg: number;
  squashAmp: number;
  armSwingX: number;
  armLiftY: number;
  armBaseY: number;
  armHandShape: HandShape;
  hairAmp: number;
  dir: 1 | -1;
  scale: number;
}

function evalSideGait(t: number, g: SideGaitParams): LocomotionEval {
  const P = BOB_PROPORTIONS;
  const floorY = P.SOLE_Y - 4 * P.U;
  const phase = ((t / g.cycleSec) % 1 + 1) % 1;

  const evalFoot = (phOffset: number) => {
    const p = (phase + phOffset) % 1;
    if (p < g.stanceFrac) {
      const s = p / g.stanceFrac;
      const x = P.CENTER_X + g.strideHalf * (1 - 2 * s);
      return { foot: [x, floorY] as P2, grounded: true, angle: 0 };
    }
    const s = (p - g.stanceFrac) / (1 - g.stanceFrac);
    const x = P.CENTER_X + g.strideHalf * (2 * s - 1);
    const lift = Math.sin(s * Math.PI) * g.liftH;
    const angle = Math.sin(s * Math.PI) * (g.stanceFrac < 0.45 ? -22 : -14);
    return { foot: [x, floorY - lift] as P2, grounded: false, angle };
  };

  const fL = evalFoot(0);
  const fR = evalFoot(0.5);

  // Brief upward flight lift during run when both feet are airborne
  const airborne = !fL.grounded && !fR.grounded;
  const doubleWave = Math.cos(phase * TWO_PI * 2);
  const bobY = doubleWave * g.bobAmp + g.bobBase - (airborne ? 11 : 0);
  const squash = Math.max(0, doubleWave) * g.squashAmp;

  const swing = Math.sin(phase * TWO_PI);
  const sy = P.STAND_SHOULDER_Y + bobY;
  const armLHand: P2 = [P.CENTER_X + swing * g.armSwingX, sy + g.armBaseY - Math.abs(swing) * g.armLiftY];
  const armRHand: P2 = [P.CENTER_X - swing * g.armSwingX, sy + g.armBaseY - Math.abs(swing) * g.armLiftY];

  // Exact ground-matched velocity during stance: (2 * strideHalf) / (stanceFrac * cycleSec)
  const unitsPerSec = (2 * g.strideHalf) / (g.stanceFrac * g.cycleSec);
  const distMeters = unitsToMeters(unitsPerSec * t, g.scale) * g.dir;

  return {
    pose: {
      view: "side",
      mirror: g.dir < 0,
      facing: 1,
      pelvisOffset: [0, bobY],
      torsoLean: g.leanDeg + Math.sin(phase * TWO_PI * 2) * 1.6,
      squash,
      breath: 0.5,
      legL: {
        foot: fL.foot,
        kneeBendDir: -1,
        grounded: fL.grounded,
        footAngleDeg: fL.angle,
      },
      legR: {
        foot: fR.foot,
        kneeBendDir: -1,
        grounded: fR.grounded,
        footAngleDeg: fR.angle,
      },
      armL: {
        hand: armLHand,
        bendDir: 1,
        front: false,
        handShape: g.armHandShape,
      },
      armR: {
        hand: armRHand,
        bendDir: 1,
        front: true,
        handShape: g.armHandShape,
      },
      face: {
        ...DEFAULT_FACE_POSE,
        hairBounce: -Math.sin(phase * TWO_PI * 2) * g.hairAmp,
      },
    },
    rootOffset: [distMeters, 0, 0],
  };
}

/**
 * Evaluates all 14+ Bob locomotion templates with natural chubby weight distribution,
 * grounded foot contact, and stride-matched decoupled root motion (zero foot sliding).
 */
export function evaluateLocomotion(
  clip: LocomotionClipId,
  tSec: number,
  opts: LocomotionEvalOpts = {}
): LocomotionEval {
  const P = BOB_PROPORTIONS;
  const u = P.U;
  const floorY = P.SOLE_Y - 4 * u;
  const speed = opts.speed ?? 1;
  const scale = opts.scale ?? 1;
  const t = Math.max(0, tSec) * speed;
  const dir: 1 | -1 = opts.direction === "left" || opts.mirror ? -1 : 1;

  // 1 & 2. Standing idle & Looking around while standing
  if (clip === "stand_idle" || clip === "look_around") {
    const view: BobView = opts.view ?? "front";
    const mirror = opts.mirror ?? false;
    const breath = 0.5 + 0.5 * Math.sin(t * 2.1);
    const sway = Math.sin(t * 1.15) * 1.6;
    const lookCycle = clip === "look_around" ? Math.sin(t * 1.55) : 0;
    const side = view === "side";

    const stanceX = side ? 12 : 44;
    const handY = P.STAND_SHOULDER_Y + 184 + breath * 2.5;
    const armSpread = side ? 16 : 134;

    return {
      pose: {
        view,
        mirror,
        facing: clip === "look_around" ? lookCycle * 0.65 : view === "threeQuarter" ? 1 : 0,
        pelvisOffset: [0, breath * 2.2],
        torsoLean: sway * 0.6,
        squash: breath * 0.012,
        breath,
        legL: {
          foot: [P.CENTER_X - stanceX, floorY],
          kneeBendDir: side ? -1 : 1,
          grounded: true,
          footAngleDeg: 0,
        },
        legR: {
          foot: [P.CENTER_X + stanceX, floorY],
          kneeBendDir: side ? -1 : -1,
          grounded: true,
          footAngleDeg: 0,
        },
        armL: {
          hand: [P.CENTER_X - armSpread, handY],
          bendDir: 1,
          front: false,
          handShape: "relaxed",
        },
        armR: {
          hand: [P.CENTER_X + armSpread, handY],
          bendDir: side ? 1 : -1,
          front: side,
          handShape: "relaxed",
        },
        face: {
          ...DEFAULT_FACE_POSE,
          lookX: lookCycle * 0.85,
          headTilt: clip === "look_around" ? lookCycle * 5.5 : sway * 0.7,
        },
      },
      rootOffset: [0, 0, 0],
    };
  }

  // 3 & 4. Normal Walk Right / Walk Left
  if (clip === "walk_right" || clip === "walk_left") {
    return evalSideGait(t, {
      cycleSec: 0.86,
      strideHalf: 58,
      stanceFrac: 0.5,
      liftH: 38,
      bobAmp: 7.5,
      bobBase: 3,
      leanDeg: 4.5,
      squashAmp: 0.032,
      armSwingX: 68,
      armLiftY: 14,
      armBaseY: 178,
      armHandShape: "relaxed",
      hairAmp: 2.5,
      dir: clip === "walk_right" ? 1 : -1,
      scale,
    });
  }

  // 5. Slow Walk (heavier relaxed chubby stroll)
  if (clip === "walk_slow") {
    return evalSideGait(t, {
      cycleSec: 1.26,
      strideHalf: 42,
      stanceFrac: 0.54,
      liftH: 24,
      bobAmp: 5.2,
      bobBase: 2.5,
      leanDeg: 2.0,
      squashAmp: 0.024,
      armSwingX: 44,
      armLiftY: 8,
      armBaseY: 184,
      armHandShape: "relaxed",
      hairAmp: 1.5,
      dir,
      scale,
    });
  }

  // 6. Fast Walk (brisk urgent pace)
  if (clip === "walk_fast") {
    return evalSideGait(t, {
      cycleSec: 0.62,
      strideHalf: 68,
      stanceFrac: 0.48,
      liftH: 48,
      bobAmp: 9.5,
      bobBase: 3.5,
      leanDeg: 8.5,
      squashAmp: 0.044,
      armSwingX: 88,
      armLiftY: 28,
      armBaseY: 164,
      armHandShape: "fist",
      hairAmp: 3.8,
      dir,
      scale,
    });
  }

  // 7. Running (dynamic flight phase, energetic chubby bounce, bent pumping fists)
  if (clip === "run") {
    return evalSideGait(t, {
      cycleSec: 0.46,
      strideHalf: 78,
      stanceFrac: 0.36,
      liftH: 66,
      bobAmp: 12.5,
      bobBase: 2,
      leanDeg: 13.5,
      squashAmp: 0.068,
      armSwingX: 98,
      armLiftY: 42,
      armBaseY: 138,
      armHandShape: "fist",
      hairAmp: 6.0,
      dir,
      scale,
    });
  }

  // 8. Start Walk (non-looping smooth ramp from standing to full walking stride)
  if (clip === "start_walk") {
    const dur = Math.max(0.3, opts.durationSec ?? 0.6);
    const raw = clamp01(t / dur);
    const ramp = smooth(raw);
    const idle = evaluateLocomotion("stand_idle", t, { view: "side", mirror: dir < 0, scale });
    const walk = evalSideGait(t * (0.55 + 0.45 * ramp), {
      cycleSec: 0.86,
      strideHalf: 58 * ramp,
      stanceFrac: 0.5,
      liftH: 38 * ramp,
      bobAmp: 7.5 * ramp,
      bobBase: 3 * ramp,
      leanDeg: 5.5 * ramp,
      squashAmp: 0.03 * ramp,
      armSwingX: 68 * ramp,
      armLiftY: 14 * ramp,
      armBaseY: 178,
      armHandShape: "relaxed",
      hairAmp: 2.5 * ramp,
      dir,
      scale,
    });
    // Exact integrated acceleration distance: avg speed ramps smoothly 0 -> full
    const fullSpeedMps = unitsToMeters((2 * 58) / (0.5 * 0.86), scale);
    const dist = fullSpeedMps * dur * (0.5 * raw * raw) * dir;
    return {
      pose: {
        ...walk.pose,
        torsoLean: lerp(idle.pose.torsoLean, walk.pose.torsoLean, ramp) + Math.sin(raw * Math.PI) * 3.5,
      },
      rootOffset: [dist, 0, 0],
    };
  }

  // 9. Stop Walk (non-looping natural braking deceleration into standing idle)
  if (clip === "stop_walk") {
    const dur = Math.max(0.3, opts.durationSec ?? 0.67);
    const raw = clamp01(t / dur);
    const decel = 1 - smooth(raw);
    const walk = evalSideGait(t * (0.45 + 0.55 * decel), {
      cycleSec: 0.86,
      strideHalf: 58 * decel,
      stanceFrac: 0.5,
      liftH: 34 * decel,
      bobAmp: 7.5 * decel,
      bobBase: 2.5 * decel,
      leanDeg: 4.5 * decel,
      squashAmp: 0.03 * decel,
      armSwingX: 64 * decel,
      armLiftY: 12 * decel,
      armBaseY: 180,
      armHandShape: "relaxed",
      hairAmp: 2.5 * decel,
      dir,
      scale,
    });
    // Natural braking lean-back & squash absorption on final plant
    const brakeLean = -Math.sin(raw * Math.PI) * 4.5;
    const brakeSq = raw > 0.45 && raw < 0.85 ? Math.sin(((raw - 0.45) / 0.4) * Math.PI) * 0.055 : 0;
    const fullSpeedMps = unitsToMeters((2 * 58) / (0.5 * 0.86), scale);
    const dist = fullSpeedMps * dur * (raw - 0.5 * raw * raw) * dir;
    return {
      pose: {
        ...walk.pose,
        torsoLean: walk.pose.torsoLean + brakeLean,
        squash: walk.pose.squash + brakeSq,
        legL: { ...walk.pose.legL, foot: [lerp(P.CENTER_X - 12, walk.pose.legL.foot[0], decel), lerp(floorY, walk.pose.legL.foot[1], decel)], grounded: decel < 0.25 || walk.pose.legL.grounded },
        legR: { ...walk.pose.legR, foot: [lerp(P.CENTER_X + 12, walk.pose.legR.foot[0], decel), lerp(floorY, walk.pose.legR.foot[1], decel)], grounded: decel < 0.25 || walk.pose.legR.grounded },
      },
      rootOffset: [dist, 0, 0],
    };
  }

  // 10 & 11. Diagonal Walks Toward Camera (3/4 view in both directions)
  if (clip === "walk_diag_toward_right" || clip === "walk_diag_toward_left") {
    const dDir = clip === "walk_diag_toward_right" ? 1 : -1;
    const cycleSec = 0.86;
    const strideHalf = 42;
    const phase = ((t / cycleSec) % 1 + 1) % 1;

    const evalFoot = (phOffset: number, baseOffX: number) => {
      const p = (phase + phOffset) % 1;
      if (p < 0.5) {
        const s = p / 0.5;
        return { foot: [P.CENTER_X + baseOffX + strideHalf * (1 - 2 * s), floorY] as P2, grounded: true, angle: 0 };
      }
      const s = (p - 0.5) / 0.5;
      const lift = Math.sin(s * Math.PI) * 34;
      return { foot: [P.CENTER_X + baseOffX + strideHalf * (2 * s - 1), floorY - lift] as P2, grounded: false, angle: -10 * Math.sin(s * Math.PI) };
    };

    const fL = evalFoot(0, -18);
    const fR = evalFoot(0.5, 18);
    const waddle = Math.sin(phase * TWO_PI);
    const bobY = Math.cos(phase * TWO_PI * 2) * 7 + 3;
    const sy = P.STAND_SHOULDER_Y + bobY;
    const dist = unitsToMeters((t / cycleSec) * (strideHalf * 4.8), scale);

    return {
      pose: {
        view: "threeQuarter",
        mirror: dDir < 0,
        facing: 1,
        pelvisOffset: [waddle * 5, bobY],
        torsoLean: 3.8 + waddle * 2.0,
        squash: Math.max(0, Math.cos(phase * TWO_PI * 2)) * 0.03,
        breath: 0.5,
        legL: { foot: fL.foot, kneeBendDir: -1, grounded: fL.grounded, footAngleDeg: fL.angle },
        legR: { foot: fR.foot, kneeBendDir: -1, grounded: fR.grounded, footAngleDeg: fR.angle },
        armL: { hand: [P.CENTER_X - 108 + waddle * 44, sy + 176 - Math.abs(waddle) * 14], bendDir: 1, front: false, handShape: "relaxed" },
        armR: { hand: [P.CENTER_X + 114 - waddle * 44, sy + 176 - Math.abs(waddle) * 14], bendDir: 1, front: true, handShape: "relaxed" },
        face: { ...DEFAULT_FACE_POSE, hairBounce: waddle * 2.2 },
      },
      rootOffset: [dDir * dist * 0.707, 0, dist * 0.707],
    };
  }

  // 12 & 13. Diagonal Walks Away from Camera (back view angled away — ZERO face!)
  if (clip === "walk_diag_away_right" || clip === "walk_diag_away_left") {
    const dDir = clip === "walk_diag_away_right" ? 1 : -1;
    const cycleSec = 0.88;
    const phase = ((t / cycleSec) % 1 + 1) % 1;
    const stepL = Math.max(0, Math.sin(phase * TWO_PI));
    const stepR = Math.max(0, Math.sin((phase + 0.5) * TWO_PI));
    const waddle = Math.sin(phase * TWO_PI);
    const bobY = Math.cos(phase * TWO_PI * 2) * 6.5 + 2.5;
    const sy = P.STAND_SHOULDER_Y + bobY;
    const dist = unitsToMeters((t / cycleSec) * 215, scale);

    return {
      pose: {
        view: "back",
        mirror: false,
        facing: dDir * 0.65,
        pelvisOffset: [waddle * 7, bobY],
        torsoLean: dDir * 2.5 + waddle * 2.8,
        squash: Math.max(0, Math.cos(phase * TWO_PI * 2)) * 0.028,
        breath: 0.5,
        legL: { foot: [P.CENTER_X - 42 + waddle * 12, floorY - stepL * 32], kneeBendDir: 1, grounded: stepL < 0.05, footAngleDeg: 0 },
        legR: { foot: [P.CENTER_X + 42 + waddle * 12, floorY - stepR * 32], kneeBendDir: -1, grounded: stepR < 0.05, footAngleDeg: 0 },
        armL: { hand: [P.CENTER_X - 130 + waddle * 8, sy + 182 - stepR * 26], bendDir: 1, front: false, handShape: "relaxed" },
        armR: { hand: [P.CENTER_X + 130 + waddle * 8, sy + 182 - stepL * 26], bendDir: -1, front: false, handShape: "relaxed" },
        face: { ...DEFAULT_FACE_POSE, hairBounce: waddle * 2.4 },
      },
      rootOffset: [dDir * dist * 0.707, 0, -dist * 0.707],
    };
  }

  // 14. Turning Left / Right While Walking (smooth curved banking path across views)
  if (clip === "turn_while_walking_right" || clip === "turn_while_walking_left") {
    const turnDir = clip === "turn_while_walking_right" ? 1 : -1;
    const dur = Math.max(0.6, opts.durationSec ?? 1.6);
    const uTurn = clamp01(t / dur);
    const theta = smooth(uTurn) * (Math.PI * 0.75); // 135-degree smooth curved turn
    const radius = 0.72;
    const rx = turnDir * radius * (1 - Math.cos(theta));
    const rz = -radius * Math.sin(theta);

    // Transition view smoothly along the turn arc: front -> threeQuarter -> side -> back
    let evalClip: LocomotionClipId = "walk_toward";
    if (uTurn < 0.25) evalClip = "walk_toward";
    else if (uTurn < 0.52) evalClip = turnDir > 0 ? "walk_diag_toward_right" : "walk_diag_toward_left";
    else if (uTurn < 0.78) evalClip = turnDir > 0 ? "walk_right" : "walk_left";
    else evalClip = turnDir > 0 ? "walk_diag_away_right" : "walk_diag_away_left";

    const base = evaluateLocomotion(evalClip, tSec, { speed, scale });
    const bankLean = Math.sin(uTurn * Math.PI) * 5.0 * turnDir;
    return {
      pose: {
        ...base.pose,
        torsoLean: base.pose.torsoLean + bankLean,
      },
      rootOffset: [rx, 0, rz],
    };
  }

  // 15. Turning Around in Place (180-degree two-step pivot: front -> 3/4 -> side -> back, or reverse)
  if (clip === "turn_around") {
    const dur = Math.max(0.4, opts.durationSec ?? 0.8);
    const raw = clamp01(t / dur);
    const prog = opts.fromBack ? 1 - raw : raw;

    let view: BobView = "front";
    let facing = 0;
    if (prog < 0.22) {
      view = "front";
      facing = (prog / 0.22) * 0.8;
    } else if (prog < 0.5) {
      view = "threeQuarter";
      facing = 1;
    } else if (prog < 0.76) {
      view = "side";
      facing = 1;
    } else {
      view = "back";
      facing = (1 - (prog - 0.76) / 0.24) * 0.4;
    }

    // Two small realistic pivot steps (foot L lifts at raw ~0.3, foot R lifts at raw ~0.7)
    const liftL = raw > 0.12 && raw < 0.48 ? Math.sin(((raw - 0.12) / 0.36) * Math.PI) * 24 : 0;
    const liftR = raw > 0.52 && raw < 0.88 ? Math.sin(((raw - 0.52) / 0.36) * Math.PI) * 24 : 0;
    const side = view === "side";
    const stanceX = side ? 14 : 44;
    const bobY = Math.sin(raw * Math.PI * 2) * 4;
    const sy = P.STAND_SHOULDER_Y + bobY;
    const armSpread = side ? 20 : 132;

    return {
      pose: {
        view,
        mirror: opts.direction === "left",
        facing,
        pelvisOffset: [0, bobY],
        torsoLean: Math.sin(raw * Math.PI) * 3.5,
        squash: Math.sin(raw * Math.PI * 2) * 0.02,
        breath: 0.5,
        legL: { foot: [P.CENTER_X - stanceX, floorY - liftL], kneeBendDir: side ? -1 : 1, grounded: liftL < 1, footAngleDeg: 0 },
        legR: { foot: [P.CENTER_X + stanceX, floorY - liftR], kneeBendDir: side ? -1 : -1, grounded: liftR < 1, footAngleDeg: 0 },
        armL: { hand: [P.CENTER_X - armSpread, sy + 182 - liftR * 0.4], bendDir: 1, front: false, handShape: "relaxed" },
        armR: { hand: [P.CENTER_X + armSpread, sy + 182 - liftL * 0.4], bendDir: side ? 1 : -1, front: side, handShape: "relaxed" },
        face: {
          ...DEFAULT_FACE_POSE,
          lookX: prog < 0.5 ? 0.75 : 0,
          hairBounce: Math.sin(raw * Math.PI) * -5.5,
        },
      },
      rootOffset: [0, 0, 0],
    };
  }

  // 16 & 17. Front walk (walk_toward) & Back walk (walk_away — ZERO face, back of head + hood!)
  const isAway = clip === "walk_away";
  const cycleSec = 0.88;
  const phase = ((t / cycleSec) % 1 + 1) % 1;
  const stepL = Math.max(0, Math.sin(phase * TWO_PI));
  const stepR = Math.max(0, Math.sin((phase + 0.5) * TWO_PI));
  const waddle = Math.sin(phase * TWO_PI);
  const bobY = Math.cos(phase * TWO_PI * 2) * 6.5 + 2.5;
  const sy = P.STAND_SHOULDER_Y + bobY;

  const walkSpeedMps = unitsToMeters(215 / cycleSec, scale);
  const dz = (isAway ? -1 : 1) * walkSpeedMps * t;

  return {
    pose: {
      view: isAway ? "back" : "front",
      mirror: false,
      facing: 0,
      pelvisOffset: [waddle * 8, bobY],
      torsoLean: waddle * 3.2,
      squash: Math.max(0, Math.cos(phase * TWO_PI * 2)) * 0.028,
      breath: 0.5,
      legL: {
        foot: [P.CENTER_X - 46 + waddle * 4, floorY - stepL * 32],
        kneeBendDir: 1,
        grounded: stepL < 0.05,
        footAngleDeg: 0,
      },
      legR: {
        foot: [P.CENTER_X + 46 + waddle * 4, floorY - stepR * 32],
        kneeBendDir: -1,
        grounded: stepR < 0.05,
        footAngleDeg: 0,
      },
      armL: {
        hand: [P.CENTER_X - 134 + waddle * 5, sy + 184 - stepR * 24],
        bendDir: 1,
        front: false,
        handShape: "relaxed",
      },
      armR: {
        hand: [P.CENTER_X + 134 + waddle * 5, sy + 184 - stepL * 24],
        bendDir: -1,
        front: false,
        handShape: "relaxed",
      },
      face: {
        ...DEFAULT_FACE_POSE,
        headTilt: -waddle * 1.8,
        hairBounce: waddle * 2.5,
      },
    },
    rootOffset: [0, 0, dz],
  };
}
