/**
 * Unified 3D procedural character blueprint schema & metric solver.
 *
 * Normalized to Head Width (H = 1.0) per `character_design_specification.md`
 * (§1, §2, §3, §6) and aligned with Bob Says So's plum-ink outline identity.
 */

export const STUDIO_PLUM_INK = "#241726";
export const SPEC_LIMB_CHARCOAL = "#1A1A1F";
export const DEFAULT_WORLD_HEAD_WIDTH = 0.5;

export type BodyArchetypeId =
  | "standard"
  | "tall"
  | "short_elderly"
  | "child"
  | "wide_chunky";

export interface BodyProportionsH {
  /** Total height in head-width units (H). */
  totalHeight: number;
  /** Overall uniform scale multiplier (e.g. 0.62 for child). */
  overallScale: number;
  /** Oblate sphere head scale [X, Y, Z] in H units. */
  headScale: [number, number, number];
  /** Vertical overlap between head bottom and torso top in H units. */
  neckOverlap: number;
  /** Torso width in H units. */
  torsoW: number;
  /** Torso height in H units. */
  torsoH: number;
  /** Torso depth in H units. */
  torsoD: number;
  /** Hip-to-floor leg length in H units. */
  legLength: number;
  /** Shoulder-to-wrist arm length in H units. */
  armLength: number;
  /** Stick-limb tube diameter in H units. */
  limbDiameter: number;
  /** Forward L-bent foot tip length in H units. */
  footLength: number;
  /** Lateral hip socket offset (±X) from center in H units. */
  hipOffsetX: number;
}

export const ARCHETYPE_PRESETS: Record<BodyArchetypeId, BodyProportionsH> = {
  standard: {
    totalHeight: 3.4,
    overallScale: 1.0,
    headScale: [1.0, 0.92, 0.96],
    neckOverlap: 0.06,
    torsoW: 0.72,
    torsoH: 1.25,
    torsoD: 0.58,
    legLength: 1.2,
    armLength: 1.15,
    limbDiameter: 0.078,
    footLength: 0.19,
    hipOffsetX: 0.17,
  },
  tall: {
    totalHeight: 3.85,
    overallScale: 1.0,
    headScale: [1.0, 0.92, 0.96],
    neckOverlap: 0.06,
    torsoW: 0.78,
    torsoH: 1.4,
    torsoD: 0.62,
    legLength: 1.46,
    armLength: 1.3,
    limbDiameter: 0.078,
    footLength: 0.19,
    hipOffsetX: 0.17,
  },
  short_elderly: {
    totalHeight: 2.8,
    overallScale: 1.0,
    headScale: [1.0, 0.92, 0.96],
    neckOverlap: 0.06,
    torsoW: 0.66,
    torsoH: 0.98,
    torsoD: 0.54,
    legLength: 0.85,
    armLength: 0.9,
    limbDiameter: 0.073,
    footLength: 0.19,
    hipOffsetX: 0.17,
  },
  child: {
    totalHeight: 2.4,
    overallScale: 0.62,
    headScale: [1.0, 0.94, 0.96],
    neckOverlap: 0.06,
    torsoW: 0.65,
    torsoH: 0.9,
    torsoD: 0.55,
    legLength: 0.76,
    armLength: 0.78,
    limbDiameter: 0.07,
    footLength: 0.19,
    hipOffsetX: 0.17,
  },
  wide_chunky: {
    totalHeight: 3.4,
    overallScale: 1.0,
    headScale: [1.0, 0.92, 0.96],
    neckOverlap: 0.06,
    torsoW: 1.12,
    torsoH: 1.32,
    torsoD: 0.7,
    legLength: 1.15,
    armLength: 1.2,
    limbDiameter: 0.084,
    footLength: 0.19,
    hipOffsetX: 0.17,
  },
};

export type HairArchetypeId =
  | "none"
  | "side_part"
  | "tufted"
  | "pompadour"
  | "bun"
  | "balding"
  | "tousled_sweep"
  | "fade_puffs"
  | "wavy_undercut"
  | "long_flow";

export interface HairSpec {
  archetype: HairArchetypeId;
  color: string;
  highlightColor?: string;
  shellRadiusScale?: number;
  lipThicknessH?: number;
  backCoverage?: number;
  contourLines?: number;
  bunPinColor?: string;
}

export type HatArchetypeId =
  | "none"
  | "cap"
  | "beanie"
  | "chef_toque"
  | "stetson"
  | "police_cap"
  | "helmet";

export interface HatSpec {
  archetype: HatArchetypeId;
  color: string;
  accentColor?: string;
  scale?: number;
  /** Backward X-pitch in degrees (default -10°) so eyebrows stay unoccluded. */
  pitchDeg?: number;
}

export type EyePresetId =
  | "dot_neutral"
  | "half_lid"
  | "happy_arc"
  | "closed_sleep"
  | "wince_chevron"
  | "wink"
  | "wide_shock"
  | "angry_glare"
  | "glow_rage"
  | "hypno_detail";

export type MouthPresetId =
  | "flat"
  | "smirk"
  | "grin_teeth"
  | "gritted"
  | "shout_open"
  | "wavy_worry"
  | "frown"
  | "talk_o"
  | "puffed_blow";

export type FaceFXId =
  | "none"
  | "sweat"
  | "head_shake"
  | "blush"
  | "anger_sparks"
  | "shock_lines"
  | "question"
  | "sparkle"
  | "zzz"
  | "idea";

export type FacialHairKind =
  | "none"
  | "stubble"
  | "goatee"
  | "mustache"
  | "cleft_chin";

export interface GlassesSpec {
  style: "none" | "rectangular" | "round" | "aviator";
  frameColor?: string;
  lensColor?: string;
  lensOpacity?: number;
}

export interface FaceIdentitySpec {
  defaultEyes: EyePresetId;
  defaultMouth: MouthPresetId;
  eyeScale?: number;
  browThicknessH?: number;
  cheekBlushColor?: string;
  facialHair?: FacialHairKind;
  facialHairColor?: string;
  glasses?: GlassesSpec;
}

export type OutfitPatternId =
  | "solid"
  | "hoodie_open"
  | "bomber_jacket"
  | "utility_overshirt"
  | "suit_tie"
  | "overalls"
  | "uniform"
  | "apron"
  | "tshirt_stripe"
  | "dress";

export interface TorsoOutfitSpec {
  pattern: OutfitPatternId;
  baseColor: string;
  undershirtColor?: string;
  accentColor?: string;
  trimColor?: string;
  pantsColor?: string;
  beltColor?: string;
  buttons?: number;
  hasPocket?: boolean;
  badgeLabel?: string;
}

export interface WristAccessorySpec {
  side: "left" | "right";
  bandColor: string;
  dialColor: string;
}

export interface LimbStyleSpec {
  color: string;
  footMode: "stub" | "sneaker";
  shoeColor?: string;
  soleColor?: string;
  wristAccessory?: WristAccessorySpec;
}

export interface OutlineSpec {
  color: string;
  thicknessH: number;
  includeLimbs: false;
}

export interface Character3DBlueprint {
  id: string;
  name: string;
  archetype: BodyArchetypeId;
  /** Base head width in world meters before `overallScale` (default 0.50m). */
  worldHeadWidth: number;
  proportions: BodyProportionsH;
  skinColor: string;
  hair: HairSpec;
  hat: HatSpec;
  face: FaceIdentitySpec;
  outfit: TorsoOutfitSpec;
  limbs: LimbStyleSpec;
  outline: OutlineSpec;
}

export interface Character3DBlueprintInput {
  id: string;
  name: string;
  archetype: BodyArchetypeId;
  worldHeadWidth?: number;
  proportions?: Partial<BodyProportionsH>;
  skinColor: string;
  hair: HairSpec;
  hat?: Partial<HatSpec>;
  face?: Partial<FaceIdentitySpec>;
  outfit: TorsoOutfitSpec;
  limbs?: Partial<LimbStyleSpec>;
  outline?: Partial<Omit<OutlineSpec, "includeLimbs">>;
}

/**
 * Merge a sparse character blueprint input with archetype & studio defaults.
 */
export function createCharacterBlueprint(
  input: Character3DBlueprintInput,
): Character3DBlueprint {
  const baseProportions = ARCHETYPE_PRESETS[input.archetype];
  const proportions: BodyProportionsH = {
    ...baseProportions,
    ...input.proportions,
    headScale: input.proportions?.headScale ?? [...baseProportions.headScale],
  };

  const hat: HatSpec = {
    archetype: input.hat?.archetype ?? "none",
    color: input.hat?.color ?? STUDIO_PLUM_INK,
    accentColor: input.hat?.accentColor,
    scale: input.hat?.scale ?? 1.18,
    pitchDeg: input.hat?.pitchDeg ?? -10,
  };

  const face: FaceIdentitySpec = {
    defaultEyes: input.face?.defaultEyes ?? "dot_neutral",
    defaultMouth: input.face?.defaultMouth ?? "flat",
    eyeScale: input.face?.eyeScale ?? 1.0,
    browThicknessH: input.face?.browThicknessH ?? 0.044,
    cheekBlushColor: input.face?.cheekBlushColor,
    facialHair: input.face?.facialHair ?? "none",
    facialHairColor: input.face?.facialHairColor,
    glasses: input.face?.glasses,
  };

  const limbs: LimbStyleSpec = {
    color: input.limbs?.color ?? SPEC_LIMB_CHARCOAL,
    footMode: input.limbs?.footMode ?? "stub",
    shoeColor: input.limbs?.shoeColor,
    soleColor: input.limbs?.soleColor,
    wristAccessory: input.limbs?.wristAccessory,
  };

  const outline: OutlineSpec = {
    color: input.outline?.color ?? STUDIO_PLUM_INK,
    thicknessH: input.outline?.thicknessH ?? 0.032,
    includeLimbs: false,
  };

  return {
    id: input.id,
    name: input.name,
    archetype: input.archetype,
    worldHeadWidth: input.worldHeadWidth ?? DEFAULT_WORLD_HEAD_WIDTH,
    proportions,
    skinColor: input.skinColor,
    hair: { ...input.hair },
    hat,
    face,
    outfit: { ...input.outfit },
    limbs,
    outline,
  };
}

export interface ResolvedBodyMetrics {
  H: number;
  headRadiusX: number;
  headRadiusY: number;
  headRadiusZ: number;
  neckOverlap: number;
  torsoW: number;
  torsoH: number;
  torsoD: number;
  legLength: number;
  armLength: number;
  limbRadius: number;
  footLength: number;
  outlineThickness: number;
  torsoBottomY: number;
  torsoTopY: number;
  headCenterY: number;
  hipOffsetX: number;
  hipY: number;
  shoulderOffsetX: number;
  shoulderY: number;
  totalHeight: number;
}

/**
 * Compute exact world-meter rig dimensions from a resolved `Character3DBlueprint`.
 */
export function resolveBodyMetrics(
  bp: Character3DBlueprint,
): ResolvedBodyMetrics {
  const p = bp.proportions;
  const H = bp.worldHeadWidth * p.overallScale;

  const headRadiusX = 0.5 * p.headScale[0] * H;
  const headRadiusY = 0.5 * p.headScale[1] * H;
  const headRadiusZ = 0.5 * p.headScale[2] * H;
  const neckOverlap = p.neckOverlap * H;

  const torsoW = p.torsoW * H;
  const torsoH = p.torsoH * H;
  const torsoD = p.torsoD * H;

  const legLength = p.legLength * H;
  const armLength = p.armLength * H;
  const limbRadius = 0.5 * p.limbDiameter * H;
  const footLength = p.footLength * H;
  const outlineThickness = bp.outline.thicknessH * H;

  const torsoBottomY = legLength;
  const torsoTopY = legLength + torsoH;
  const headCenterY = torsoTopY - neckOverlap + headRadiusY;

  const hipOffsetX = p.hipOffsetX * H;
  const hipY = torsoBottomY + 0.08 * H;
  const shoulderOffsetX = torsoW * 0.47;
  const shoulderY = torsoTopY - 0.25 * H;
  const totalHeight = headCenterY + headRadiusY;

  return {
    H,
    headRadiusX,
    headRadiusY,
    headRadiusZ,
    neckOverlap,
    torsoW,
    torsoH,
    torsoD,
    legLength,
    armLength,
    limbRadius,
    footLength,
    outlineThickness,
    torsoBottomY,
    torsoTopY,
    headCenterY,
    hipOffsetX,
    hipY,
    shoulderOffsetX,
    shoulderY,
    totalHeight,
  };
}
