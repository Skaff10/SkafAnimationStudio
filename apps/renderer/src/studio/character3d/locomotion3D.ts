import * as THREE from "three";
import type { ResolveFaceOpts } from "./faceController";
import type { Studio3DCharacter } from "./Studio3DCharacter";

export type LocomotionState3D =
  | "IDLE"
  | "WALK"
  | "RUN"
  | "SNEAK"
  | "SIT"
  | "CRAWL"
  | "LADDER"
  | "ZERO_G";

export type SitVariant3D =
  | "chair"
  | "front_splayed"
  | "lounge"
  | "ground_lean"
  | "slumped";

export type ArmGesture3D =
  | "none"
  | "hands_on_hips"
  | "arms_crossed"
  | "point"
  | "arms_up_panic"
  | "shrug"
  | "facepalm"
  | "clap"
  | "cheer"
  | "wave";

export interface LocomotionParams3D {
  cycleHz: number;
  bodyBobY: number;
  torsoPitchXDeg: number;
  torsoRollZDeg: number;
  strideZ: number;
  footLiftY: number;
  armSwingXDeg: number;
  elbowBendDeg: number;
  armSharpness: number;
}

export const LOCOMOTION_PRESETS: Record<
  "IDLE" | "WALK" | "RUN" | "SNEAK" | "SIT",
  LocomotionParams3D
> = {
  IDLE: {
    cycleHz: 0.45,
    bodyBobY: 0.015,
    torsoPitchXDeg: 0,
    torsoRollZDeg: 1.5,
    strideZ: 0,
    footLiftY: 0,
    armSwingXDeg: 3,
    elbowBendDeg: 15,
    armSharpness: 0.12,
  },
  WALK: {
    cycleHz: 1.0,
    bodyBobY: 0.075,
    torsoPitchXDeg: 7,
    torsoRollZDeg: 5.5,
    strideZ: 0.78,
    footLiftY: 0.22,
    armSwingXDeg: 32,
    elbowBendDeg: 25,
    armSharpness: 0.45,
  },
  RUN: {
    cycleHz: 1.75,
    bodyBobY: 0.12,
    torsoPitchXDeg: 24,
    torsoRollZDeg: 6,
    strideZ: 1.28,
    footLiftY: 0.38,
    armSwingXDeg: 65,
    elbowBendDeg: 90,
    armSharpness: 0.9,
  },
  SNEAK: {
    cycleHz: 0.75,
    bodyBobY: 0.04,
    torsoPitchXDeg: 25,
    torsoRollZDeg: 7,
    strideZ: 0.62,
    footLiftY: 0.3,
    armSwingXDeg: 18,
    elbowBendDeg: 70,
    armSharpness: 0.85,
  },
  SIT: {
    cycleHz: 0.35,
    bodyBobY: 0.008,
    torsoPitchXDeg: -6,
    torsoRollZDeg: 1,
    strideZ: 0,
    footLiftY: 0,
    armSwingXDeg: 0,
    elbowBendDeg: 60,
    armSharpness: 0.75,
  },
};

export interface Character3DAnimateOpts {
  state: LocomotionState3D;
  timeSec: number;
  gesture?: ArmGesture3D;
  sitVariant?: SitVariant3D;
  seatHeightY?: number;
  standToSitProgress?: number;
  squashImpulseTimeSec?: number;
  squashImpulseAmp?: number;
  cameraWorldPos?: THREE.Vector3;
  cameraCheatWeight?: number;
  face?: Omit<ResolveFaceOpts, "identity">;
  headBeatTimeSec?: number;
  pointTargetLocal?: THREE.Vector3;
}

const TWO_PI = Math.PI * 2;
const rad = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Spec §7 damped squash-and-stretch impulse (`scaleY = 1 + amp * exp(-10t) * sin(24t)`).
 */
export function evalSquashStretchImpulse(
  timeSinceImpulseSec: number,
  amp = -0.1
): number {
  if (timeSinceImpulseSec < 0 || timeSinceImpulseSec >= 1.0) return 1.0;
  return (
    1.0 +
    amp * Math.exp(-10 * timeSinceImpulseSec) * Math.sin(24 * timeSinceImpulseSec)
  );
}

/**
 * Cubic ease-in-out stand-to-sit transition with subtle -0.04H settle bounce.
 */
export function evalStandToSitEase(progress: number): {
  sitFactor: number;
  settleBounceH: number;
} {
  const t = clamp01(progress);
  const sitFactor =
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let settleBounceH = 0;
  if (t >= 0.85 && t <= 1.0) {
    const u = (t - 0.85) / 0.15;
    settleBounceH = -0.04 * Math.sin(u * Math.PI);
  }
  return { sitFactor, settleBounceH };
}

// Pre-allocated scratch vectors (zero-GC per frame)
const _lHand = new THREE.Vector3();
const _rHand = new THREE.Vector3();
const _lArmPole = new THREE.Vector3();
const _rArmPole = new THREE.Vector3();
const _lFoot = new THREE.Vector3();
const _rFoot = new THREE.Vector3();
const _lLegPole = new THREE.Vector3();
const _rLegPole = new THREE.Vector3();
const _standHandL = new THREE.Vector3();
const _standHandR = new THREE.Vector3();
const _standFootL = new THREE.Vector3();
const _standFootR = new THREE.Vector3();
const _invBodyMat = new THREE.Matrix4();

function evalGaitStep(
  phase: number,
  strideZ: number,
  liftY: number,
  aerialFrac = 0
): { z: number; y: number; pitchRad: number } {
  const p = ((phase % 1) + 1) % 1;
  const stanceFrac = 0.5 * (1 - aerialFrac);
  if (p < stanceFrac) {
    const s = p / stanceFrac;
    return { z: lerp(0.5 * strideZ, -0.5 * strideZ, s), y: 0, pitchRad: 0 };
  }
  const s = (p - stanceFrac) / (1 - stanceFrac);
  const arc = Math.sin(s * Math.PI);
  return {
    z: lerp(-0.5 * strideZ, 0.5 * strideZ, s),
    y: arc * liftY,
    pitchRad: arc * rad(12),
  };
}

function applyArmGestureOverride(
  gesture: ArmGesture3D,
  character: Studio3DCharacter,
  timeSec: number,
  pointTargetLocal?: THREE.Vector3
): number | null {
  if (gesture === "none") return null;
  const m = character.metrics;
  const H = m.H;
  const shY = m.shoulderY;
  const torsoMidY = m.torsoBottomY + m.torsoH * 0.5;

  switch (gesture) {
    case "hands_on_hips": {
      _lHand.set(-0.35 * H, torsoMidY - 0.15 * H, 0.05 * H);
      _rHand.set(0.35 * H, torsoMidY - 0.15 * H, 0.05 * H);
      _lArmPole.set(-1.0, 0.0, -0.2);
      _rArmPole.set(1.0, 0.0, -0.2);
      return 0.75;
    }

    case "arms_crossed": {
      const zFront = m.torsoD * 0.5 + 0.06 * H;
      _lHand.set(0.28 * H, torsoMidY + 0.06 * H, zFront);
      _rHand.set(-0.28 * H, torsoMidY + 0.02 * H, zFront + 0.03 * H);
      _lArmPole.set(-0.7, -0.2, 0.6);
      _rArmPole.set(0.7, -0.2, 0.6);
      return 0.55;
    }

    case "point": {
      if (pointTargetLocal) {
        _rHand.copy(pointTargetLocal);
      } else {
        _rHand.set(m.shoulderOffsetX + 0.18 * H, shY + 0.06 * H, m.armLength * 0.92);
      }
      _lHand.set(-0.35 * H, torsoMidY - 0.15 * H, 0.05 * H);
      _lArmPole.set(-1.0, 0, -0.2);
      _rArmPole.set(0.4, -0.3, 0.2);
      return 0.6;
    }

    case "arms_up_panic": {
      const jL = Math.sin(timeSec * TWO_PI * 8) * 0.03 * H;
      const jR = Math.cos(timeSec * TWO_PI * 8.5) * 0.03 * H;
      _lHand.set(-m.shoulderOffsetX - 0.26 * H, shY + m.armLength * 0.78 + jL, 0.08 * H);
      _rHand.set(m.shoulderOffsetX + 0.26 * H, shY + m.armLength * 0.78 + jR, 0.08 * H);
      _lArmPole.set(-0.8, -0.3, -0.3);
      _rArmPole.set(0.8, -0.3, -0.3);
      return 0.2;
    }

    case "shrug": {
      _lHand.set(-m.shoulderOffsetX - 0.34 * H, shY + 0.05 * H, 0.18 * H);
      _rHand.set(m.shoulderOffsetX + 0.34 * H, shY + 0.05 * H, 0.18 * H);
      _lArmPole.set(-0.6, -0.8, -0.2);
      _rArmPole.set(0.6, -0.8, -0.2);
      return 0.65;
    }

    case "facepalm": {
      _rHand.set(0.04 * H, m.headCenterY, m.headRadiusZ + 0.04 * H);
      _lHand.set(-m.shoulderOffsetX - 0.1 * H, shY - m.armLength * 0.9, 0.04 * H);
      _lArmPole.set(-0.8, -0.2, -0.5);
      _rArmPole.set(0.7, -0.3, 0.6);
      return 0.75;
    }

    case "clap": {
      const clap = Math.abs(Math.sin(timeSec * TWO_PI * 2.2));
      const sep = 0.03 * H + clap * 0.2 * H;
      const cz = m.torsoD * 0.5 + 0.24 * H;
      _lHand.set(-sep, torsoMidY + 0.14 * H, cz);
      _rHand.set(sep, torsoMidY + 0.14 * H, cz);
      _lArmPole.set(-0.8, -0.2, 0.2);
      _rArmPole.set(0.8, -0.2, 0.2);
      return 0.7;
    }

    case "cheer": {
      const pump = Math.sin(timeSec * TWO_PI * 2.4) * 0.14 * H;
      _lHand.set(-m.shoulderOffsetX - 0.18 * H, shY + m.armLength * 0.74 + pump, 0.12 * H);
      _rHand.set(m.shoulderOffsetX + 0.18 * H, shY + m.armLength * 0.74 - pump, 0.12 * H);
      _lArmPole.set(-0.8, -0.2, -0.2);
      _rArmPole.set(0.8, -0.2, -0.2);
      return 0.5;
    }

    case "wave": {
      const sw = Math.sin(timeSec * TWO_PI * 2.2) * 0.18 * H;
      _rHand.set(m.shoulderOffsetX + 0.3 * H + sw, shY + m.armLength * 0.68, 0.14 * H);
      _lHand.set(-m.shoulderOffsetX - 0.1 * H, shY - m.armLength * 0.9, 0.04 * H);
      _lArmPole.set(-0.8, -0.2, -0.5);
      _rArmPole.set(0.9, -0.3, -0.2);
      return 0.3;
    }
  }
}

/**
 * Evaluate procedural locomotion, sitting, gestures, squash impulse, and camera cheat.
 */
export function evaluateCharacter3DAnimation(
  character: Studio3DCharacter,
  opts: Character3DAnimateOpts
): void {
  const m = character.metrics;
  const H = m.H;
  const t = opts.timeSec;

  let bodyY = 0;
  let pitchDeg = 0;
  let rollDeg = 0;
  let headPitchDeg = 0;
  let headLagOffsetY = 0;
  let armSharpness = 0.25;
  let leftFootYaw = 0.28;
  let rightFootYaw = -0.28;
  let leftFootPitch = 0;
  let rightFootPitch = 0;

  _lArmPole.set(-0.8, -0.2, -0.5);
  _rArmPole.set(0.8, -0.2, -0.5);
  _lLegPole.set(-0.15, 0.1, 1.0);
  _rLegPole.set(0.15, 0.1, 1.0);

  const restHandY = Math.max(0.1 * H, m.shoulderY - m.armLength * 0.92);
  const restHandX = m.shoulderOffsetX + 0.1 * H;

  switch (opts.state) {
    case "IDLE": {
      const p = LOCOMOTION_PRESETS.IDLE;
      const w = t * TWO_PI * p.cycleHz;
      bodyY = Math.sin(w) * p.bodyBobY * H;
      rollDeg = Math.sin(w * 0.5) * p.torsoRollZDeg;
      armSharpness = p.armSharpness;

      _lHand.set(-restHandX, restHandY, 0.04 * H);
      _rHand.set(restHandX, restHandY, 0.04 * H);
      _lFoot.set(-m.hipOffsetX * 1.05, 0, 0);
      _rFoot.set(m.hipOffsetX * 1.05, 0, 0);
      break;
    }

    case "WALK": {
      const p = LOCOMOTION_PRESETS.WALK;
      const phase = t * p.cycleHz;
      const bob = (tSec: number) =>
        -Math.abs(Math.cos(tSec * p.cycleHz * TWO_PI)) * p.bodyBobY * H;
      bodyY = bob(t);
      const laggedBob = bob(Math.max(0, t - 0.075));
      headLagOffsetY = (laggedBob - bodyY) * 0.85;

      pitchDeg = p.torsoPitchXDeg;
      rollDeg = Math.sin(phase * TWO_PI) * p.torsoRollZDeg;
      armSharpness = p.armSharpness;

      const sL = evalGaitStep(phase, p.strideZ * H, p.footLiftY * H, 0);
      const sR = evalGaitStep(phase + 0.5, p.strideZ * H, p.footLiftY * H, 0);
      _lFoot.set(-m.hipOffsetX, sL.y, sL.z);
      _rFoot.set(m.hipOffsetX, sR.y, sR.z);
      leftFootYaw = 0;
      rightFootYaw = 0;
      leftFootPitch = sL.pitchRad;
      rightFootPitch = sR.pitchRad;

      const sw = Math.sin(phase * TWO_PI);
      const armZ = Math.sin(rad(p.armSwingXDeg)) * m.armLength * 0.72;
      _lHand.set(-restHandX, restHandY + Math.abs(sw) * 0.06 * H, -sw * armZ);
      _rHand.set(restHandX, restHandY + Math.abs(sw) * 0.06 * H, sw * armZ);
      break;
    }

    case "RUN": {
      const p = LOCOMOTION_PRESETS.RUN;
      const phase = t * p.cycleHz;
      const bobWave = Math.cos(phase * TWO_PI * 2);
      const sL = evalGaitStep(phase, p.strideZ * H, p.footLiftY * H, 0.15);
      const sR = evalGaitStep(phase + 0.5, p.strideZ * H, p.footLiftY * H, 0.15);
      const aerial = sL.y > 0.01 && sR.y > 0.01 ? 0.08 * H : 0;
      bodyY = bobWave * p.bodyBobY * H * 0.5 + aerial;

      pitchDeg = p.torsoPitchXDeg;
      rollDeg = Math.sin(phase * TWO_PI) * p.torsoRollZDeg;
      armSharpness = p.armSharpness;

      _lFoot.set(-m.hipOffsetX, sL.y, sL.z);
      _rFoot.set(m.hipOffsetX, sR.y, sR.z);
      leftFootYaw = 0;
      rightFootYaw = 0;
      leftFootPitch = sL.pitchRad * 1.4;
      rightFootPitch = sR.pitchRad * 1.4;

      const sw = Math.sin(phase * TWO_PI);
      const pumpZ = Math.sin(rad(p.armSwingXDeg)) * m.armLength * 0.55;
      _lHand.set(-m.shoulderOffsetX - 0.12 * H, m.shoulderY - 0.28 * m.armLength, -sw * pumpZ + 0.18 * H);
      _rHand.set(m.shoulderOffsetX + 0.12 * H, m.shoulderY - 0.28 * m.armLength, sw * pumpZ + 0.18 * H);
      break;
    }

    case "SNEAK": {
      const p = LOCOMOTION_PRESETS.SNEAK;
      const phase = t * p.cycleHz;
      bodyY = -0.22 * H + Math.cos(phase * TWO_PI * 2) * p.bodyBobY * H;
      pitchDeg = p.torsoPitchXDeg;
      headPitchDeg = -18;
      rollDeg = Math.sin(phase * TWO_PI) * p.torsoRollZDeg;
      armSharpness = p.armSharpness;

      const sL = evalGaitStep(phase, p.strideZ * H, p.footLiftY * H, 0);
      const sR = evalGaitStep(phase + 0.5, p.strideZ * H, p.footLiftY * H, 0);
      _lFoot.set(-m.hipOffsetX, sL.y, sL.z);
      _rFoot.set(m.hipOffsetX, sR.y, sR.z);
      leftFootYaw = 0;
      rightFootYaw = 0;
      leftFootPitch = rad(20);
      rightFootPitch = rad(20);

      const sw = Math.sin(phase * TWO_PI);
      _lHand.set(-m.shoulderOffsetX - 0.18 * H, m.shoulderY - 0.3 * H, 0.26 * H - sw * 0.16 * H);
      _rHand.set(m.shoulderOffsetX + 0.18 * H, m.shoulderY - 0.3 * H, 0.26 * H + sw * 0.16 * H);
      break;
    }

    case "SIT": {
      const variant = opts.sitVariant ?? "chair";
      const seatY = opts.seatHeightY ?? m.legLength * 0.52;
      const { sitFactor, settleBounceH } = evalStandToSitEase(
        opts.standToSitProgress ?? 1.0
      );
      const sitDrop = seatY - m.torsoBottomY + settleBounceH * H;
      bodyY = lerp(0, sitDrop, sitFactor);
      armSharpness = 0.72;

      if (variant === "lounge") pitchDeg = lerp(0, -12, sitFactor);
      else if (variant === "ground_lean") {
        pitchDeg = lerp(0, -28, sitFactor);
        bodyY = lerp(0, -m.torsoBottomY + 0.04 * H, sitFactor);
      } else if (variant === "slumped") {
        headPitchDeg = lerp(0, 16, sitFactor);
      }

      const kneeSpread = variant === "front_splayed" ? 0.28 * H : m.hipOffsetX * 1.15;
      _lLegPole.set(-0.28, 0.2, 1.0);
      _rLegPole.set(0.28, 0.2, 1.0);

      _standFootL.set(-m.hipOffsetX * 1.05, 0, 0);
      _standFootR.set(m.hipOffsetX * 1.05, 0, 0);

      if (variant === "ground_lean") {
        _lFoot.set(-kneeSpread, 0.04 * H, 0.85 * H);
        _rFoot.set(kneeSpread, 0.04 * H, 0.72 * H);
      } else {
        const dangle = seatY > m.legLength * 0.58 ? Math.sin(t * 2.2) * 0.08 * H : 0;
        const footY = Math.max(0, seatY - 0.65 * H);
        _lFoot.set(-kneeSpread, footY, 0.5 * H + dangle);
        _rFoot.set(kneeSpread, footY, 0.5 * H - dangle);
      }
      _lFoot.lerpVectors(_standFootL, _lFoot, sitFactor);
      _rFoot.lerpVectors(_standFootR, _rFoot, sitFactor);
      leftFootYaw = 0.14;
      rightFootYaw = -0.14;

      _standHandL.set(-restHandX, restHandY, 0.04 * H);
      _standHandR.set(restHandX, restHandY, 0.04 * H);
      if (variant === "slumped") {
        _lHand.set(-m.shoulderOffsetX - 0.08 * H, m.shoulderY - m.armLength * 0.88, 0.08 * H);
        _rHand.set(m.shoulderOffsetX + 0.08 * H, m.shoulderY - m.armLength * 0.88, 0.08 * H);
      } else {
        _lHand.set(-m.shoulderOffsetX - 0.12 * H, m.torsoBottomY + 0.12 * H, 0.36 * H);
        _rHand.set(m.shoulderOffsetX + 0.12 * H, m.torsoBottomY + 0.12 * H, 0.36 * H);
      }
      _lHand.lerpVectors(_standHandL, _lHand, sitFactor);
      _rHand.lerpVectors(_standHandR, _rHand, sitFactor);
      break;
    }

    case "CRAWL": {
      const cyc = t * 1.1 * TWO_PI;
      bodyY = -m.torsoBottomY + 0.45 * H;
      pitchDeg = 82;
      headPitchDeg = -70;
      armSharpness = 0.8;
      _lHand.set(-m.hipOffsetX * 1.2, 0.04 * H, 0.72 * H + Math.sin(cyc) * 0.25 * H);
      _rHand.set(m.hipOffsetX * 1.2, 0.04 * H, 0.72 * H - Math.sin(cyc) * 0.25 * H);
      _lFoot.set(-m.hipOffsetX * 1.3, 0.05 * H, -0.58 * H - Math.sin(cyc) * 0.22 * H);
      _rFoot.set(m.hipOffsetX * 1.3, 0.05 * H, -0.58 * H + Math.sin(cyc) * 0.22 * H);
      leftFootYaw = 0;
      rightFootYaw = 0;
      break;
    }

    case "LADDER": {
      const cyc = t * 1.0 * TWO_PI;
      const climbL = Math.max(0, Math.sin(cyc));
      const climbR = Math.max(0, -Math.sin(cyc));
      bodyY = Math.sin(cyc * 2) * 0.04 * H;
      armSharpness = 0.85;
      _lHand.set(-0.24 * H, m.shoulderY + 0.35 * H + climbL * 0.3 * H, 0.32 * H);
      _rHand.set(0.24 * H, m.shoulderY + 0.35 * H + climbR * 0.3 * H, 0.32 * H);
      _lFoot.set(-0.2 * H, climbR * 0.28 * H, 0.2 * H);
      _rFoot.set(0.2 * H, climbL * 0.28 * H, 0.2 * H);
      leftFootYaw = 0;
      rightFootYaw = 0;
      break;
    }

    case "ZERO_G": {
      const w = t * 0.3 * TWO_PI;
      bodyY = 0.22 * H + Math.sin(w) * 0.12 * H;
      rollDeg = Math.sin(w * 0.7) * 10;
      pitchDeg = Math.cos(w * 0.6) * 8;
      armSharpness = 0.05;
      _lHand.set(-restHandX - 0.16 * H, restHandY + Math.sin(w + 0.8) * 0.2 * H, 0.18 * H);
      _rHand.set(restHandX + 0.16 * H, restHandY + Math.sin(w + 2.3) * 0.2 * H, 0.18 * H);
      _lFoot.set(-m.hipOffsetX * 1.2, 0.14 * H + Math.sin(w + 1.5) * 0.1 * H, 0.1 * H);
      _rFoot.set(m.hipOffsetX * 1.2, 0.14 * H + Math.sin(w + 3.1) * 0.1 * H, -0.1 * H);
      break;
    }
  }

  const gestureSharpness = applyArmGestureOverride(
    opts.gesture ?? "none",
    character,
    t,
    opts.pointTargetLocal
  );
  if (gestureSharpness !== null) {
    armSharpness = gestureSharpness;
  }

  character.bodyPivot.position.set(0, bodyY, 0);
  character.bodyPivot.rotation.set(rad(pitchDeg), 0, rad(rollDeg));
  character.headPivot.position.y = m.headCenterY + headLagOffsetY;
  character.headPivot.rotation.x = rad(headPitchDeg);

  if (opts.squashImpulseTimeSec !== undefined) {
    character.setBodySquash(
      evalSquashStretchImpulse(
        opts.squashImpulseTimeSec,
        opts.squashImpulseAmp ?? -0.1
      )
    );
  } else {
    character.bodyPivot.scale.set(1, 1, 1);
  }

  // Transform world-space CRAWL / LADDER hand targets into bodyPivot local space
  if ((opts.state === "CRAWL" || opts.state === "LADDER") && (opts.gesture ?? "none") === "none") {
    character.bodyPivot.updateMatrix();
    _invBodyMat.copy(character.bodyPivot.matrix).invert();
    _lHand.applyMatrix4(_invBodyMat);
    _rHand.applyMatrix4(_invBodyMat);
  }

  if (opts.cameraWorldPos) {
    character.setHeadCameraCheat(
      opts.cameraWorldPos,
      opts.cameraCheatWeight ?? 0.28
    );
  }

  if (opts.face) {
    character.setFace(opts.face);
  }

  if (opts.headBeatTimeSec !== undefined) {
    character.setHeadMicroBounce(opts.headBeatTimeSec);
  }

  character.updateLimbs({
    leftHand: _lHand,
    rightHand: _rHand,
    leftArmPole: _lArmPole,
    rightArmPole: _rArmPole,
    armSharpness,
    leftFoot: _lFoot,
    rightFoot: _rFoot,
    leftFootYaw,
    rightFootYaw,
    leftFootPitch,
    rightFootPitch,
    leftLegPole: _lLegPole,
    rightLegPole: _rLegPole,
  });
}
