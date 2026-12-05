// Unified re-exports of the proven reference-grade 2D-in-3D rendering primitives
// from apps/renderer/src/videos/bridge/ so both Bob Says So and Peter and Co share
// the exact same visual baseline.
export {
  twoTone,
  untone,
  TONE,
  CHAR,
  LFB,
} from "../videos/bridge/shade";
export {
  LIGHTS,
  LOOK,
  type LightPreset,
  type WorldLook,
} from "../videos/bridge/lights";
export {
  cardShade,
  blobMaterial,
  CARD_K,
  GRAD_K,
  GRAD_KB,
  TINT_K,
} from "../videos/bridge/cardshade";
export {
  InkPass,
  NOINK,
  noInkFallback,
  type InkOptions,
} from "../videos/bridge/ink";
export {
  LensBlur,
  LensBlurEffect,
  GrainEffect,
} from "../videos/bridge/lensblur";
import {
  GradeEffect,
  GRADE_DAY2,
  GRADE_GOLDEN2,
  type GradeParams,
} from "../videos/bridge/grade";
export {
  GradeEffect,
  GRADES,
  GRADE_STRENGTH,
  GRADE_DAY2,
  GRADE_GOLDEN2,
  gradeFor,
  type GradeParams,
} from "../videos/bridge/grade";
export {
  Pool,
  Actor,
  Fx,
  SU,
  type Req,
  type Place,
  type FxPlace,
  type CamInfo,
} from "../videos/bridge/cast";
export {
  Pen,
  INK,
  SKIN,
  SKINS,
  RIFLEMAN,
  OFFICER,
  KID,
  PARENT,
  soldier,
  townsfolk,
  mul,
  shade,
  mix,
  blobPts,
  headBlob,
  thickAngle,
  bodyFront,
  bodySide,
  fxContact,
  fxShadow,
  fxBlob,
  fxNote,
  fxBurst,
  fxSplash,
  fxStars,
  fxCreak,
  fxRing,
  type Build,
  type Outfit,
  type Blob,
  type Expr,
  type FrontOpts,
  type SideOpts,
} from "../videos/bridge/toon";
export {
  Batch,
  Strand,
  V,
  lam,
  quad,
  tri,
  boxGeo,
  prop,
  kitClone,
  type Kit,
  type Ray,
} from "../videos/bridge/build";
export {
  rng,
  ctex,
  rep,
  jit,
  planksHD,
  beamHD,
  stoneHD,
  cobbleHD,
  roofHD,
  grassHD,
  facadeHD,
  waterMarks,
  waterNear,
  waterFar,
  cloudHD,
  CLOUD_DAY,
  CLOUD_GOLD,
  brick,
  beam,
  bed,
} from "../videos/bridge/paint";
export { loadKit } from "../videos/bridge/world";

export type StudioGradeMode = "day" | "golden" | "night" | "interior";

/** Calibrated night grade: preserves shadow legibility, gentle cool shadow tint, subtle vignette. */
export const GRADE_NIGHT: GradeParams = {
  ky: [0.015, 0.125, 0.305, 0.575, 0.815, 0.935, 1.0],
  sat: [0.92, 1.04, 1.08],
  tintS: [0.018, -0.004],
  tintM: [0.004, 0.0],
  tintH: [-0.008, 0.006],
  vig: [0.18, 0.42],
};

/** Calibrated interior grade: balanced midtones, clean skin/wall separation, soft vignette. */
export const GRADE_INTERIOR: GradeParams = {
  ky: [0.008, 0.11, 0.29, 0.585, 0.825, 0.94, 1.0],
  sat: [0.96, 1.06, 1.03],
  tintS: [0.008, 0.001],
  tintM: [-0.002, 0.002],
  tintH: [-0.005, 0.004],
  vig: [0.14, 0.45],
};

export const STUDIO_GRADES: Record<StudioGradeMode, GradeParams> = {
  day: GRADE_DAY2,
  golden: GRADE_GOLDEN2,
  night: GRADE_NIGHT,
  interior: GRADE_INTERIOR,
};

export const STUDIO_GRADE_STRENGTH: Record<StudioGradeMode, number> = {
  day: 1,
  golden: 1,
  night: 1,
  interior: 1,
};

/** Apply a calibrated studio grade preset (only updates uniforms when the mode changes). */
export function studioGradeFor(fx: GradeEffect, mode: StudioGradeMode): void {
  const tag = fx as unknown as { _studioLight?: string };
  if (tag._studioLight !== mode) {
    fx.set(STUDIO_GRADES[mode]);
    tag._studioLight = mode;
  }
  fx.amount = STUDIO_GRADE_STRENGTH[mode];
}
