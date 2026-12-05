import type { BobReaction } from "../../../../apps/renderer/src/studio";

export type P2 = [number, number];
export type V3 = [number, number, number];
export type CastId = "bob" | "jack" | "cal";

export type BobView = "front" | "threeQuarter" | "side" | "back";

export type HandShape =
  | "relaxed"
  | "open"
  | "point"
  | "thumbsUp"
  | "thumbsDown"
  | "fist"
  | "grip"
  | "flat";

export type BobMouthShape =
  | "neutral"
  | "smile"
  | "grin"
  | "laugh"
  | "frown"
  | "sad"
  | "openO"
  | "shockO"
  | "grimace"
  | "smirk"
  | "sarcastic"
  | "wave"
  | "talking";

export interface BobArmTarget {
  /** Target hand position in 600x1000 canvas coordinates (relative to character origin). */
  hand: P2;
  /** Elbow bend direction (-1 or +1 perpendicular to shoulder->hand vector). */
  bendDir: -1 | 1;
  /** Whether the arm renders in front of the torso. */
  front: boolean;
  /** Articulated hand pose. */
  handShape: HandShape;
  /** Optional explicit hand rotation override in degrees (defaults to forearm direction). */
  handRotDeg?: number;
}

export interface BobLegTarget {
  /** Target foot/ankle position in 600x1000 canvas coordinates. */
  foot: P2;
  /** Knee bend direction (-1 or +1). */
  kneeBendDir: -1 | 1;
  /** Locks foot to floor line (prevents sinking below SOLE_Y). */
  grounded: boolean;
  /** Foot tilt in degrees (0 = flat on ground). */
  footAngleDeg: number;
  /** Optional: render leg in front of torso (e.g. front cross-legged floor sit). */
  front?: boolean;
  /** Optional 2D perspective foreshortening factor (0.5..1.0) when thighs point toward camera. */
  foreshorten?: number;
}

export interface BobFacePose {
  /** Vertical offset in design units (negative = raised, positive = lowered). */
  browLHeight: number;
  browRHeight: number;
  /** Brow tilt in degrees (positive = angled down toward nose/angry, negative = worried). */
  browLAngle: number;
  browRAngle: number;
  /** Eye openness: 0 = closed, 0.5 = half-lidded, 1 = normal open, 1.35 = wide shock. */
  eyeOpenL: number;
  eyeOpenR: number;
  /** Extra sclera visibility for shock/surprised (0..1). */
  eyeWide: number;
  /** Pupil scale multiplier (0.6..1.2). */
  pupilScale: number;
  /** Gaze direction (-1..1). */
  lookX: number;
  lookY: number;
  /** Blink closure override (0..1). */
  blink: number;
  /** Active mouth style. */
  mouthShape: BobMouthShape;
  /** Jaw / mouth openness (0..1). */
  jawOpen: number;
  /** Mouth width multiplier (0.7..1.3). */
  mouthWidth: number;
  /** Cheek lift (0..1, rises on smile/laugh). */
  cheekLift: number;
  /** Rosy cheek blush intensity (0.35 = Bob default, 1.0 = embarrassed). */
  blush: number;
  /** Tears intensity (0..1). */
  tears: number;
  /** Head tilt in degrees. */
  headTilt: number;
  /** Vertical head nod offset in design units. */
  headNod: number;
  /** Secondary hair follow-through tilt in degrees. */
  hairBounce: number;
  /** Optional 2D comic reaction overlay. */
  reaction: BobReaction;
  reactionPhase: number;
}

export interface BobSkeletonPose {
  view: BobView;
  mirror: boolean;
  /** Horizontal facial/torso shift (-1 left .. 0 center .. +1 right). */
  facing: number;
  /** Pelvis/hip displacement in canvas units [dx, dy] (+dy = lower, -dy = higher). */
  pelvisOffset: P2;
  /** Torso lean in degrees (+ = right/forward in side view). */
  torsoLean: number;
  /** Squash & stretch factor (-0.18..0.18). */
  squash: number;
  /** Subtle breathing chest expansion (0..1). */
  breath: number;
  legL: BobLegTarget;
  legR: BobLegTarget;
  armL: BobArmTarget;
  armR: BobArmTarget;
  face: BobFacePose;
}

/** Real-world 3D furniture dimensions in meters for zero-clipping sitting/interactions. */
export interface FurnitureDimensions {
  /** Height of the seat surface above floorY in meters (e.g. 0.48 m). */
  seatHeight: number;
  /** Front-to-back depth of the seat in meters (e.g. 0.44 m). */
  seatDepth: number;
  seatWidth?: number;
  backrestHeight?: number;
  /** Soft cushion sink in meters (0 for wood chair, 0.04–0.07 for sofa/bed). */
  cushionSink?: number;
  tableHeight?: number;
  armrestHeight?: number;
}

export type LocomotionClipId =
  | "stand_idle"
  | "look_around"
  | "walk_right"
  | "walk_left"
  | "walk_toward"
  | "walk_away"
  | "walk_diag_toward_right"
  | "walk_diag_toward_left"
  | "walk_diag_away_right"
  | "walk_diag_away_left"
  | "walk_slow"
  | "walk_fast"
  | "run"
  | "start_walk"
  | "stop_walk"
  | "turn_while_walking_right"
  | "turn_while_walking_left"
  | "turn_around";

export type FurnitureType = "chair" | "dining_chair" | "sofa" | "bed" | "floor";

export type SittingClipId =
  | "sit_chair"
  | "sit_dining_chair"
  | "sit_sofa"
  | "sit_bed"
  | "sit_floor"
  | "sit_lean_back"
  | "sit_lean_forward"
  | "sit_cross_legs"
  | "sit_fidget"
  | "sit_get_comfortable"
  | "stand_to_sit"
  | "sit_to_stand"
  | "stand_to_sit_chair"
  | "sit_to_stand_chair";

export type GestureClipId =
  | "none"
  | "wave"
  | "point"
  | "thumbs_up"
  | "thumbs_down"
  | "clap"
  | "scratch_head"
  | "facepalm"
  | "hands_on_hips"
  | "arms_crossed"
  | "shrug"
  | "raise_both_hands"
  | "cover_face"
  | "show_something"
  | "pick_up"
  | "put_down"
  | "throw_object"
  | "catch_object"
  | "hold_object"
  | "eat"
  | "drink"
  | "type_keyboard"
  | "use_phone"
  | "play_video_games"
  | "talk_gestures"
  | "frustrated_hands"
  | "excited_hands"
  | "panic_flail"
  | "freeze_shock"
  | "broom_swing"
  | "towel_wave"
  | "reach_ceiling"
  | "press_buttons"
  | "nervous_fidget";

export type ExpressionClipId =
  | "neutral"
  | "baked"
  | "talking"
  | "smiling"
  | "laughing"
  | "crying"
  | "angry"
  | "shocked"
  | "surprised"
  | "confused"
  | "worried"
  | "scared"
  | "disgusted"
  | "embarrassed"
  | "sad"
  | "excited"
  | "sleepy"
  | "suspicious"
  | "sarcastic"
  | "eye_rolling"
  | "smirking"
  | "thinking";

export type InteractionClipId =
  | "none"
  | "interact_pickup_table"
  | "interact_pickup_floor"
  | "interact_put_on_table"
  | "interact_open_door"
  | "interact_close_door"
  | "interact_sit_at_table"
  | "interact_drink_cup"
  | "interact_eat_food"
  | "interact_pickup_phone"
  | "interact_use_computer"
  | "interact_game_controller"
  | "interact_throw"
  | "interact_reach_height";

/** Real-world 3D target coordinates relative to Bob's anchor [x, floorY, z] in meters. */
export interface ObjectTarget {
  /** Horizontal distance from Bob's center in meters (+ = forward in side view / right in front view). */
  dx: number;
  /** Contact height above floorY in meters (e.g. 0.08 floor, 0.78 table object, 0.96 doorknob, 1.55 high shelf). */
  height: number;
  /** Optional supporting surface height in meters (tabletop / desk height for clearance). */
  surfaceHeight?: number;
  /** Optional object radius in meters so Bob's palm grips the surface instead of clipping inside. */
  radius?: number;
}

/** Exact solved world-space hand socket transform for locking 3D props cleanly to Bob's hands. */
export interface BobHandSocket {
  /** Offset in world meters from Bob's world anchor [x, floorY, z]. */
  worldOffset: V3;
  /** Solved 600x1000 canvas coordinate after IK & torso lean. */
  canvas: P2;
  /** Forearm direction angle in radians. */
  angleRad: number;
  /** True when Bob is actively gripping/carrying the target prop on this frame. */
  attached: boolean;
}

export interface BobHandSockets {
  leftHand: BobHandSocket;
  rightHand: BobHandSocket;
  /** Normalized 0..1 prop state (e.g. door open fraction, throw flight phase, reach completion). */
  propProgress: number;
}

export interface LipSyncOverride {
  mouth: "closed" | "mid" | "open" | "o";
  speaking: boolean;
  headBob: number;
}

export interface BobRigRequest {
  /** Which main cast member this rig evaluates for (defaults to "bob"). */
  castId?: CastId;
  frame: number;
  fps?: number;
  /** Override view explicitly when standing/idle (optional). */
  view?: BobView;
  mirror?: boolean;
  /** Base Layer 1a: Locomotion clip (ignored if sitting is provided). */
  locomotion?: {
    clip: LocomotionClipId;
    speed?: number;
    startFrame?: number;
    /** Optional duration in frames for non-looping clips (start_walk, stop_walk, turn_around, turn_while_walking_*). */
    durationFrames?: number;
    /** Facing travel direction for side locomotion clips (walk_slow, walk_fast, run, start_walk, stop_walk). */
    direction?: "right" | "left";
    /** For turn_around: start facing away and turn toward camera (defaults to false: front -> back). */
    fromBack?: boolean;
    blendFrom?: LocomotionClipId;
    blendT?: number;
  };
  /** Base Layer 1b: Sitting clip (takes precedence over locomotion when set). */
  sitting?: {
    clip: SittingClipId;
    furniture: FurnitureDimensions;
    /** Target furniture style for stand_to_sit / sit_to_stand / lean / cross_legs / fidget clips. */
    furnitureType?: FurnitureType;
    view?: BobView;
    mirror?: boolean;
    startFrame?: number;
    durationFrames?: number;
  };
  /** Layer 2: Independent hand/arm gesture override. */
  gesture?: {
    clip: GestureClipId;
    hand?: "left" | "right" | "both";
    speed?: number;
    weight?: number;
    startFrame?: number;
  };
  /** Layer 2b: Object interaction override with real-world 3D contact targeting (takes precedence over gesture). */
  interaction?: {
    clip: InteractionClipId;
    target?: ObjectTarget;
    hand?: "left" | "right" | "both";
    speed?: number;
    weight?: number;
    startFrame?: number;
    durationFrames?: number;
  };
  /** Layer 3: Independent facial expression & smooth transition. */
  expression?: {
    clip: ExpressionClipId;
    blendFrom?: ExpressionClipId;
    blendT?: number;
    lookX?: number;
    lookY?: number;
    blink?: number;
    reaction?: BobReaction;
    reactionPhase?: number;
  };
  /** Optional lip-sync override from StudioActing.lipSyncFromWords. */
  lipSync?: LipSyncOverride;
  /** Character world scale (defaults to 1.0). */
  scale?: number;
}

export interface BobRigResult {
  pose: BobSkeletonPose;
  /** Decoupled root displacement in world meters [dx, dy, dz] from clip startFrame. */
  rootOffset: V3;
  /** Exact solved 3D hand sockets & prop state for zero-clipping 3D prop attachment. */
  sockets: BobHandSockets;
  /** Deterministic quantized cache key safe for StudioCastStage Pool. */
  cacheKey: string;
}
