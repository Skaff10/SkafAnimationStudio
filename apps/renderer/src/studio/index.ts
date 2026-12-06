export * from "./rendering";
export {
  StudioLightingRig,
  STUDIO_LIGHT_PRESETS,
  type StudioMood,
  type StudioLightConfig,
  type StudioLightingRigOptions,
  type PracticalLightOpts,
  type PracticalLightHandle,
} from "./StudioLightingRig";
export {
  StudioCastStage,
  tierForDistance,
  type StudioActorPlacement,
  type StudioCastStageUpdateOpts,
} from "./StudioCastStage";
export {
  DOF_PRESETS,
  clamp01,
  smooth,
  glide,
  lerp3,
  pushK,
  dolly,
  zoom,
  kickAt,
  applyKick,
  applyCamera,
  frameSubjects9x16,
  splineCam,
  orbitCam,
  springPush,
  handheldDrift,
  rackFocus,
  traumaShake,
  traumaDecay,
  dutchRoll,
  crashZoom,
  anticipatedPush,
  dampedFollow,
  applyDrift,
  type FrameSubject,
  type FrameSubjectsOpts,
  type V3,
} from "./StudioCamera";
export {
  drawBobCharacter,
  type BobExpr,
  type BobPose,
  type BobHair,
  type BobReaction,
  type BobArmPose,
  type BobOutfit,
  type BobCharOpts,
} from "./drawBobCharacter";
export {
  springStep,
  squashImpulse,
  blinkOnBeats,
  lipSyncFromWords,
  animateArm,
  idleArm,
  gestureFromWords,
  type ArmKey,
  type ArmActing,
  type MouthShape,
} from "./StudioActing";
export {
  SparkEmitter,
  DustMotes,
  SmokePuffs,
  createDiegeticSign,
  type SparkEmitterOpts,
  type DustMotesOpts,
  type SmokePuffsOpts,
  type DiegeticSignOpts,
} from "./StudioVfx";
export { StudioPostPipeline, type StudioPostPipelineProps } from "./StudioPostPipeline";
export {
  StudioCaptionsOverlay,
  type StudioCaptionsOverlayProps,
  type WordTimingItem,
  type StudioCalloutItem,
} from "./StudioCaptionsOverlay";

export { drawArmLimb, drawHand, type HandShape, type DrawArmLimbOpts } from "./StudioHands";
export { ImpactBurst, lightFlicker, type ImpactBurstOpts } from "./StudioFx";
export { computeActorRelight, relightActorCanvas, type StageLighting, type StageLightSource, type ActorRelight } from "./StudioRelight";
export { enablePracticalLighting } from "./StudioPracticalTone";
export { evalMotion, type MotionId, type ArmAng } from "./StudioMotions";
export * from "./character3d";
