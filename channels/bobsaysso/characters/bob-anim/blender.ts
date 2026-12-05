import { enforcePoseConstraints } from "./ik";
import { evaluateLocomotion } from "./locomotion";
import { evaluateSitting } from "./sitting";
import { evaluateGesture } from "./gestures";
import { computeHandSockets, evaluateInteraction } from "./interactions";
import { applyLipSyncToFace, blendFacePose, evaluateExpression } from "./expressions";
import type { BobArmTarget, BobLegTarget, BobRigRequest, BobRigResult, BobSkeletonPose, P2, V3 } from "./types";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp2 = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

const blendArm = (a: BobArmTarget, b: BobArmTarget, t: number): BobArmTarget => ({
  hand: lerp2(a.hand, b.hand, t),
  bendDir: t < 0.5 ? a.bendDir : b.bendDir,
  front: t < 0.5 ? a.front : b.front,
  handShape: t < 0.5 ? a.handShape : b.handShape,
  handRotDeg:
    a.handRotDeg !== undefined && b.handRotDeg !== undefined
      ? lerp(a.handRotDeg, b.handRotDeg, t)
      : t < 0.5
        ? a.handRotDeg
        : b.handRotDeg,
});

const blendLeg = (a: BobLegTarget, b: BobLegTarget, t: number): BobLegTarget => ({
  foot: lerp2(a.foot, b.foot, t),
  kneeBendDir: t < 0.5 ? a.kneeBendDir : b.kneeBendDir,
  grounded: t < 0.5 ? a.grounded : b.grounded,
  footAngleDeg: lerp(a.footAngleDeg, b.footAngleDeg, t),
  front: t < 0.5 ? a.front : b.front,
  foreshorten: lerp(a.foreshorten ?? 1, b.foreshorten ?? 1, t),
});

/** Smoothly interpolates two full BobSkeletonPoses. */
export function blendSkeletonPose(a: BobSkeletonPose, b: BobSkeletonPose, tRaw: number): BobSkeletonPose {
  const t = clamp01(tRaw);
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    view: t < 0.5 ? a.view : b.view,
    mirror: t < 0.5 ? a.mirror : b.mirror,
    facing: lerp(a.facing, b.facing, t),
    pelvisOffset: lerp2(a.pelvisOffset, b.pelvisOffset, t),
    torsoLean: lerp(a.torsoLean, b.torsoLean, t),
    squash: lerp(a.squash, b.squash, t),
    breath: lerp(a.breath, b.breath, t),
    legL: blendLeg(a.legL, b.legL, t),
    legR: blendLeg(a.legR, b.legR, t),
    armL: blendArm(a.armL, b.armL, t),
    armR: blendArm(a.armR, b.armR, t),
    face: blendFacePose(a.face, b.face, t),
  };
}

const q = (v: number, step = 2) => Math.round(v / step) * step;

/**
 * Generates a deterministic quantized cache key so StudioCastStage Pool
 * stays memory-safe without allocating runaway canvases across frames.
 */
function buildCacheKey(p: BobSkeletonPose, castId = "bob"): string {
  const f = p.face;
  return [
    `${castId}Rig`,
    p.view,
    p.mirror ? "m" : "n",
    q(p.facing * 20, 2),
    q(p.pelvisOffset[0], 3),
    q(p.pelvisOffset[1], 3),
    q(p.torsoLean, 1),
    q(p.squash * 100, 2),
    q(p.legL.foot[0], 4),
    q(p.legL.foot[1], 4),
    q(p.legR.foot[0], 4),
    q(p.legR.foot[1], 4),
    q(p.armL.hand[0], 4),
    q(p.armL.hand[1], 4),
    p.armL.handShape,
    q(p.armR.hand[0], 4),
    q(p.armR.hand[1], 4),
    p.armR.handShape,
    f.mouthShape,
    q(f.jawOpen * 10, 1),
    q(f.eyeOpenL * 10, 1),
    q(f.browLAngle, 3),
    q(f.blink * 4, 1),
    q(f.lookX * 10, 2),
    q(f.lookY * 10, 2),
    q(f.eyeWide * 10, 2),
    q(f.blush * 10, 2),
    q(f.tears * 10, 2),
    q(f.headTilt, 2),
    q(f.headNod, 2),
    f.reaction,
    q(f.reactionPhase * 10, 1),
  ].join("|");
}

/**
 * Unified 4-layer Bob animation evaluator:
 *   Layer 1: Base locomotion or sitting (with root motion decoupled)
 *   Layer 2: Independent upper-body hand/arm gesture (smooth weight blend)
 *   Layer 3: Independent facial expression + transitions + audio lip-sync
 *   Layer 4: Physical contact constraints (floor lock + 3D furniture clearance)
 */
export function evaluateBobRig(req: BobRigRequest): BobRigResult {
  const fps = req.fps ?? 30;
  const scale = req.scale ?? 1;
  const tGlobal = req.frame / fps;

  // ---- Layer 1: Base Locomotion or Sitting ----
  let pose: BobSkeletonPose;
  let rootOffset: V3 = [0, 0, 0];

  if (req.sitting) {
    const startF = req.sitting.startFrame ?? 0;
    const tSit = Math.max(0, (req.frame - startF) / fps);
    pose = evaluateSitting(req.sitting.clip, req.sitting.furniture, tSit, {
      furnitureType: req.sitting.furnitureType,
      view: req.sitting.view ?? req.view ?? "side",
      mirror: req.sitting.mirror ?? req.mirror ?? false,
      scale,
      durationSec: (req.sitting.durationFrames ?? 27) / fps,
    });
  } else {
    const loc = req.locomotion ?? { clip: "stand_idle" as const };
    const startF = loc.startFrame ?? 0;
    const tLoc = Math.max(0, (req.frame - startF) / fps);
    const locOpts = {
      speed: loc.speed,
      view: req.view,
      mirror: req.mirror,
      scale,
      durationSec: loc.durationFrames !== undefined ? loc.durationFrames / fps : undefined,
      direction: loc.direction,
      fromBack: loc.fromBack,
    };
    const cur = evaluateLocomotion(loc.clip, tLoc, locOpts);
    pose = cur.pose;
    rootOffset = cur.rootOffset;

    if (loc.blendFrom && loc.blendT !== undefined && loc.blendT < 1) {
      const prev = evaluateLocomotion(loc.blendFrom, tLoc, locOpts);
      pose = blendSkeletonPose(prev.pose, pose, loc.blendT);
    }
  }

  // ---- Layer 2: Independent Hand/Arm Gestures OR World-Space Object Interactions ----
  let attachedLeft = false;
  let attachedRight = false;
  let propProgress = 0;

  if (req.interaction && req.interaction.clip !== "none") {
    const w = clamp01(req.interaction.weight ?? 1);
    if (w > 0.001) {
      const startF = req.interaction.startFrame ?? 0;
      const tInt = Math.max(0, (req.frame - startF) / fps);
      const ov = evaluateInteraction(req.interaction.clip, pose, tInt, {
        target: req.interaction.target,
        hand: req.interaction.hand,
        speed: req.interaction.speed,
        durationSec:
          req.interaction.durationFrames !== undefined ? req.interaction.durationFrames / fps : undefined,
        scale,
      });
      pose = {
        ...pose,
        pelvisOffset: ov.pelvisOffsetAdd
          ? [pose.pelvisOffset[0] + ov.pelvisOffsetAdd[0] * w, pose.pelvisOffset[1] + ov.pelvisOffsetAdd[1] * w]
          : pose.pelvisOffset,
        torsoLean: pose.torsoLean + (ov.torsoLeanAdd ?? 0) * w,
        squash: pose.squash + (ov.squashAdd ?? 0) * w,
        legL: ov.legL ? blendLeg(pose.legL, ov.legL, w) : pose.legL,
        legR: ov.legR ? blendLeg(pose.legR, ov.legR, w) : pose.legR,
        armL: ov.armL ? blendArm(pose.armL, ov.armL, w) : pose.armL,
        armR: ov.armR ? blendArm(pose.armR, ov.armR, w) : pose.armR,
        face: {
          ...pose.face,
          lookX: ov.lookX !== undefined ? lerp(pose.face.lookX, ov.lookX, w) : pose.face.lookX,
          lookY: ov.lookY !== undefined ? lerp(pose.face.lookY, ov.lookY, w) : pose.face.lookY,
          headNod: pose.face.headNod + (ov.headNodAdd ?? 0) * w,
        },
      };
      attachedLeft = ov.attachedLeft ?? false;
      attachedRight = ov.attachedRight ?? false;
      propProgress = ov.propProgress ?? 0;
    }
  } else if (req.gesture && req.gesture.clip !== "none") {
    const w = clamp01(req.gesture.weight ?? 1);
    if (w > 0.001) {
      const startF = req.gesture.startFrame ?? 0;
      const tGest = Math.max(0, (req.frame - startF) / fps);
      const ov = evaluateGesture(req.gesture.clip, pose, tGest, {
        hand: req.gesture.hand,
        speed: req.gesture.speed,
      });
      pose = {
        ...pose,
        armL: ov.armL ? blendArm(pose.armL, ov.armL, w) : pose.armL,
        armR: ov.armR ? blendArm(pose.armR, ov.armR, w) : pose.armR,
        torsoLean: pose.torsoLean + (ov.torsoLeanAdd ?? 0) * w,
      };
    }
  }

  // ---- Layer 3: Independent Facial Expressions + Transitions + Lip Sync ----
  if (req.expression) {
    let face = evaluateExpression(req.expression.clip, tGlobal);
    if (req.expression.blendFrom && req.expression.blendT !== undefined && req.expression.blendT < 1) {
      const prevFace = evaluateExpression(req.expression.blendFrom, tGlobal);
      face = blendFacePose(prevFace, face, req.expression.blendT);
    }
    if (req.expression.lookX !== undefined) face = { ...face, lookX: req.expression.lookX };
    if (req.expression.lookY !== undefined) face = { ...face, lookY: req.expression.lookY };
    if (req.expression.blink !== undefined) face = { ...face, blink: req.expression.blink };
    if (req.expression.reaction !== undefined) {
      face = {
        ...face,
        reaction: req.expression.reaction,
        reactionPhase: req.expression.reactionPhase ?? (tGlobal * 1.5) % 1,
      };
    }
    // Preserve base clip head motion (e.g. look_around or interaction gaze if expression didn't override)
    if (req.expression.lookX === undefined && Math.abs(pose.face.lookX) > 0.01) {
      face = { ...face, lookX: pose.face.lookX };
    }
    if (req.expression.lookY === undefined && Math.abs(pose.face.lookY) > 0.01) {
      face = { ...face, lookY: pose.face.lookY };
    }
    pose = { ...pose, face };
  }

  if (req.lipSync) {
    pose = { ...pose, face: applyLipSyncToFace(pose.face, req.lipSync) };
  }

  // ---- Layer 4: Contact & Anti-Clipping Constraints ----
  pose = enforcePoseConstraints(pose, {
    furniture: req.sitting?.furniture,
    scale,
  });

  const sockets = computeHandSockets(pose, {
    scale,
    attachedLeft,
    attachedRight,
    propProgress,
  });

  return {
    pose,
    rootOffset,
    sockets,
    cacheKey: buildCacheKey(pose, req.castId ?? "bob"),
  };
}
